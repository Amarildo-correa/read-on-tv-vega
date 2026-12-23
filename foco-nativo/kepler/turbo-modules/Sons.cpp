#include "Sons.h"
#include "Timbres.h"

#include <Kepler/turbomodule/TMLog.h>
#include <apmf/process.h>
#include <apmf/iface/com/amazon/kepler/audio/ISoundPlayer.h>
#include <apmf/iface/com/amazon/kepler/audio/ISoundPlayerFactory.h>

#include <array>
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <cstdint>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <thread>

namespace audio = apmf::iface::com::amazon::kepler::audio;

namespace myTM {
namespace {
// Tocadores por som, usados em rodízio. stop() e play() seguidos no mesmo tocador derrubam o
// app (SIGSEGV na biblioteca: o stream interno é retomado depois de destruído, visto no VVD
// segurando o direcional). Por isso nenhum tocador é parado: cada tecla usa o que está livre.
constexpr int kTocadores = 4;
// Um tocador só volta a tocar depois disto: o som (até 120 ms) e o desmonte do stream interno.
constexpr int64_t kOcupadoMs = 300;
// O toque de notificação é mais longo que os sons do controle.
constexpr int64_t kOcupadoAvisoMs = 1400;
// O Vega entrega alguns eventos duas vezes.
constexpr int64_t kRepetidoMs = 120;
// O Voltar é consultado mais de uma vez por aperto.
constexpr int64_t kRepetidoVoltarMs = 300;

int64_t agoraMs() {
    return std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now().time_since_epoch())
        .count();
}

std::atomic<int64_t> gMudoAte{0};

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
                auto const ocupado = som == static_cast<int>(Som::Aviso) ? kOcupadoAvisoMs : kOcupadoMs;
                if (agora - vezes[livre] < ocupado) continue;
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
    if (nome == "aviso") tocar(Som::Aviso);
    else if (nome == "borda") tocar(Som::Borda);
    else if (nome == "voltar") tocar(Som::Voltar);
    else if (nome == "menu") tocar(Som::Menu);
    else if (nome == "ok") tocar(Som::Ok);
    else if (nome == "direcional") tocar(Som::Direcional);
}

void silenciarDirecional(int ms) { gMudoAte = agoraMs() + ms; }

}  // namespace myTM
