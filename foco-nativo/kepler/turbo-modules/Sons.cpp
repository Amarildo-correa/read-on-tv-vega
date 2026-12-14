#include "Sons.h"

#include <Kepler/turbomodule/TMLog.h>
#include <apmf/process.h>
#include <apmf/iface/com/amazon/kepler/audio/ISoundPlayer.h>
#include <apmf/iface/com/amazon/kepler/audio/ISoundPlayerFactory.h>

#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <condition_variable>
#include <cstdint>
#include <cstdio>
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
constexpr int kSons = 5;
// Tocadores por som, usados em rodízio. stop() e play() seguidos no mesmo tocador derrubam o
// app (SIGSEGV na biblioteca: o stream interno é retomado depois de destruído, visto no VVD
// segurando o direcional). Por isso nenhum tocador é parado: cada tecla usa o que está livre.
constexpr int kTocadores = 4;
// Um tocador só volta a tocar depois disto: o som (até 100 ms) e o desmonte do stream interno.
constexpr int64_t kOcupadoMs = 300;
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

// Notas senoidais em sequência, cada uma com rampa de 4 ms (sem estalo): PCM 16 bits mono.
std::vector<int16_t> gerar(std::initializer_list<Nota> notas) {
    constexpr int rampa = kRate * 4 / 1000;
    std::vector<int16_t> pcm;
    for (auto const& nota : notas) {
        int const total = kRate * nota.ms / 1000;
        for (int i = 0; i < total; i++) {
            double env = 1.0;
            if (i < rampa) env = double(i) / rampa;
            else if (i >= total - rampa) env = double(total - i) / rampa;
            pcm.push_back(static_cast<int16_t>(std::sin(2.0 * M_PI * nota.hz * i / kRate) * env * 0.3 * 32767));
        }
    }
    return pcm;
}

// Na ordem de `Som`. No máximo 100 ms cada.
std::array<std::vector<int16_t>, kSons> gerarTodos() {
    return {
        gerar({{1400, 60}}),                       // direcional: toque agudo
        gerar({{880, 40}, {1320, 60}}),            // OK: duas notas subindo
        gerar({{700, 40}, {466, 60}}),             // Voltar: duas notas descendo
        gerar({{988, 30}, {740, 30}, {988, 40}}),  // Menu: três notas, vai e volta
        gerar({{220, 80}}),                        // borda: um toque grave
    };
}

void escrever32(std::FILE* f, uint32_t v) {
    uint8_t const b[4] = {uint8_t(v), uint8_t(v >> 8), uint8_t(v >> 16), uint8_t(v >> 24)};
    std::fwrite(b, 1, 4, f);
}
void escrever16(std::FILE* f, uint16_t v) {
    uint8_t const b[2] = {uint8_t(v), uint8_t(v >> 8)};
    std::fwrite(b, 1, 2, f);
}

// O ISoundPlayer toca arquivo: grava o PCM como WAV (48 kHz, mono, 16 bits).
void gravarWav(std::string const& caminho, std::vector<int16_t> const& pcm) {
    std::FILE* f = std::fopen(caminho.c_str(), "wb");
    if (!f) throw std::runtime_error("não grava " + caminho);
    uint32_t const dados = static_cast<uint32_t>(pcm.size() * 2);
    std::fwrite("RIFF", 1, 4, f);
    escrever32(f, 36 + dados);
    std::fwrite("WAVEfmt ", 1, 8, f);
    escrever32(f, 16);
    escrever16(f, 1);  // PCM
    escrever16(f, 1);  // mono
    escrever32(f, kRate);
    escrever32(f, kRate * 2);
    escrever16(f, 2);
    escrever16(f, 16);
    std::fwrite("data", 1, 4, f);
    escrever32(f, dados);
    for (int16_t s : pcm) escrever16(f, static_cast<uint16_t>(s));
    std::fclose(f);
}

// Thread própria: cria os tocadores e chama o play() fora da UI.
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
        std::array<std::array<apmf::detail::Ptr<audio::ISoundPlayer>, kTocadores>, kSons> tocadores;
        std::array<std::array<int64_t, kTocadores>, kSons> inicio{};  // quando cada um tocou
        try {
            auto componente = apmf::GetProcessObject()->tryGetComponent("/com.amazon.kepler.soundplayer");
            auto fabrica = componente ? componente.TryQueryInterface<audio::ISoundPlayerFactory>() : nullptr;
            if (!fabrica) throw std::runtime_error("sem ISoundPlayerFactory");
            // Os tipos IDL são construídos pela string: as constantes viram símbolo indefinido.
            audio::AudioAttributes atributos{};
            atributos.contentType = audio::AudioContentType{"SONIFICATION"};
            atributos.usage = audio::AudioUsage{"MEDIA"};
            atributos.tag = audio::AudioStreamTag{""};
            auto const sons = gerarTodos();
            for (int i = 0; i < kSons; i++) {
                auto const caminho = "/tmp/foconativo-" + std::to_string(i) + ".wav";
                gravarWav(caminho, sons[i]);
                for (auto& t : tocadores[i]) t = fabrica->makeSoundPlayer(caminho, atributos);
            }
            TMERROR("[FocoNativo] SoundPlayer pronto");
        } catch (std::exception const& e) {
            TMERROR(std::string("[FocoNativo] SoundPlayer: ") + e.what());
            return;
        }
        for (;;) {
            int som;
            {
                std::unique_lock<std::mutex> trava(mutex_);
                cv_.wait(trava, [this] { return pendente_.has_value(); });
                som = static_cast<int>(*pendente_);
                pendente_.reset();
            }
            try {
                // O que tocou há mais tempo; se nem ele terminou, esta tecla fica sem som.
                auto& vezes = inicio[som];
                int livre = 0;
                for (int i = 1; i < kTocadores; i++) {
                    if (vezes[i] < vezes[livre]) livre = i;
                }
                auto const agora = agoraMs();
                if (agora - vezes[livre] < kOcupadoMs) continue;
                vezes[livre] = agora;
                tocadores[som][livre]->play();
            } catch (std::exception const& e) {
                TMERROR(std::string("[FocoNativo] play: ") + e.what());
            }
        }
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
