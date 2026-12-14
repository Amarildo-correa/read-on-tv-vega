#include "Sons.h"

#include <Kepler/turbomodule/TMLog.h>
#include <apmf/process.h>
#include <apmf/iface/com/amazon/kepler/audio/IAudioStream.h>
#include <apmf/iface/com/amazon/kepler/audio/IAudioStreamPlayback.h>
#include <apmf/iface/com/amazon/kepler/audio/IAudioStreamPlaybackBuilder.h>

#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <condition_variable>
#include <cstdint>
#include <initializer_list>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <thread>
#include <vector>

namespace audio = apmf::iface::com::amazon::kepler::audio;

namespace myTM {
namespace {
constexpr int kRate = 48000;
// Menor fila que INICIA no VVD: 2 x 960 quadros (40 ms no total).
constexpr int kFrames = 960;
constexpr int kBuffers = 2;
constexpr int kSons = 5;
// O Vega entrega alguns eventos duas vezes.
constexpr int64_t kRepetidoMs = 120;
// O Voltar é consultado mais de uma vez por aperto.
constexpr int64_t kRepetidoVoltarMs = 300;

int64_t agoraMs() {
    return std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now().time_since_epoch())
        .count();
}

std::atomic<int64_t> gMudoAte{0};

struct Nota {
    int hz;
    int ms;
};

// Notas senoidais em sequência, cada uma com rampa de 4 ms (sem estalo), completadas com
// silêncio até múltiplo do buffer (um bloco parcial ficaria parado na fila).
std::vector<uint8_t> gerar(std::initializer_list<Nota> notas) {
    constexpr int rampa = kRate * 4 / 1000;
    std::vector<uint8_t> pcm;
    for (auto const& nota : notas) {
        int const total = kRate * nota.ms / 1000;
        for (int i = 0; i < total; i++) {
            double env = 1.0;
            if (i < rampa) env = double(i) / rampa;
            else if (i >= total - rampa) env = double(total - i) / rampa;
            auto const s = static_cast<int16_t>(std::sin(2.0 * M_PI * nota.hz * i / kRate) * env * 0.3 * 32767);
            pcm.push_back(static_cast<uint8_t>(s & 0xff));
            pcm.push_back(static_cast<uint8_t>((s >> 8) & 0xff));
        }
    }
    constexpr size_t bloco = kFrames * 2;
    pcm.resize((pcm.size() + bloco - 1) / bloco * bloco, 0);
    return pcm;
}

// Na ordem de `Som`. No máximo 100 ms cada.
std::array<std::vector<uint8_t>, kSons> gerarTodos() {
    return {
        gerar({{1400, 60}}),                       // direcional: toque agudo
        gerar({{880, 40}, {1320, 60}}),            // OK: duas notas subindo
        gerar({{700, 40}, {466, 60}}),             // Voltar: duas notas descendo
        gerar({{988, 30}, {740, 30}, {988, 40}}),  // Menu: três notas, vai e volta
        gerar({{220, 80}}),                        // borda: um toque grave
    };
}

// Thread própria: cria o stream e faz os write() (que bloqueiam) fora da UI.
class Tocador {
public:
    Tocador() : thread_([this] { rodar(); }) {}
    void pedir(Som som) {
        {
            std::lock_guard<std::mutex> trava(mutex_);
            pendente_ = som;  // não acumula: vale a última tecla
        }
        cv_.notify_one();
    }

private:
    void rodar() {
        apmf::detail::Ptr<audio::IAudioStreamPlayback> stream;
        auto const sons = gerarTodos();
        try {
            auto componente = apmf::GetProcessObject()->tryGetComponent("/com.amazon.kepler.audiostream");
            auto modulo = componente ? componente.TryQueryInterface<audio::IAudioStream>() : nullptr;
            if (!modulo) throw std::runtime_error("sem IAudioStream");
            // Os tipos IDL são construídos pela string: as constantes viram símbolo indefinido.
            audio::AudioConfig const config{kRate, audio::SampleFormat{"PCM_16_BIT"}, audio::ChannelMask{"MASK_MONO"},
                                            audio::SampleLayout::INTERLEAVED};
            audio::AudioAttributes atributos{};
            atributos.contentType = audio::AudioContentType{"SONIFICATION"};
            atributos.usage = audio::AudioUsage{"MEDIA"};
            atributos.tag = audio::AudioStreamTag{""};
            auto builder = modulo->makeAudioPlaybackBuilder();
            builder->audioConfig(config);
            builder->audioAttributes(atributos);
            builder->framesPerBuffer(kFrames);
            builder->bufferCount(kBuffers);
            stream = builder->build();
            stream->start();
            // O 1º áudio de um stream novo sai deformado: gasta um bloco de silêncio.
            std::vector<uint8_t> const silencio(kFrames * 2, 0);
            stream->write({silencio.data(), silencio.size()});
        } catch (std::exception const& e) {
            TMERROR(std::string("[FocoNativo] stream: ") + e.what());
            return;
        }
        for (;;) {
            Som som;
            {
                std::unique_lock<std::mutex> trava(mutex_);
                cv_.wait(trava, [this] { return pendente_.has_value(); });
                som = *pendente_;
                pendente_.reset();
            }
            try {
                auto const& pcm = sons[static_cast<int>(som)];
                // Bloco a bloco: uma tecla nova corta o som atual em vez de esperar o fim.
                for (size_t em = 0; em < pcm.size() && !temPendente(); em += kFrames * 2) {
                    stream->write({pcm.data() + em, kFrames * 2});
                }
            } catch (std::exception const& e) {
                TMERROR(std::string("[FocoNativo] write: ") + e.what());
            }
        }
    }

    bool temPendente() {
        std::lock_guard<std::mutex> trava(mutex_);
        return pendente_.has_value();
    }

    std::mutex mutex_;
    std::condition_variable cv_;
    std::optional<Som> pendente_;
    std::thread thread_;  // por último: os outros membros já existem quando ela começa
};

// Vive até o processo acabar (sem destrutor no encerramento).
Tocador& tocador() {
    static Tocador* t = new Tocador();
    return *t;
}
}  // namespace

void prepararSons() { tocador(); }

void tocar(Som som) {
    static std::array<std::atomic<int64_t>, kSons> ultimo{};
    auto const agora = agoraMs();
    // O direcional com a tecla segurada anda mais devagar que isto; repetido é o mesmo movimento.
    auto const janela = som == Som::Direcional ? 30 : som == Som::Voltar ? kRepetidoVoltarMs : kRepetidoMs;
    if (agora - ultimo[static_cast<int>(som)].exchange(agora) < janela) return;
    if (som == Som::Direcional && agora < gMudoAte) return;
    tocador().pedir(som);
}

void tocarPorNome(std::string_view nome) {
    if (nome == "borda") tocar(Som::Borda);
    else if (nome == "voltar") tocar(Som::Voltar);
    else if (nome == "menu") tocar(Som::Menu);
    else if (nome == "ok") tocar(Som::Ok);
    else if (nome == "direcional") tocar(Som::Direcional);
}

void silenciarDirecional(int ms) { gMudoAte = agoraMs() + ms; }

}  // namespace myTM
