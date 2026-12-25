#include "FocoNativo.h"
#include "Focaveis.h"
#include "Sons.h"

#include <Kepler/turbomodule/TMLog.h>
#include <apmf/fn.h>
#include <apmf/iface/com/amazon/apmf/IDataObject.h>
#include <apmf/iface/com/amazon/kepler/concurrency/ICallable.h>
#include <apmf/iface/com/amazon/kepler/concurrency/IConcurrencyModule.h>
#include <apmf/iface/com/amazon/kepler/runtime/IInteractiveComponentInstance.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/react/IReactModule.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/react/IReactModule2.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/react/ITypefaceRegistry.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/CacheType.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IImageCacheManager.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IView.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IViewModule.h>

#include <charconv>
#include <chrono>
#include <cstdint>
#include <cstdio>
#include <exception>
#include <thread>
#include <unordered_map>

#include <sys/stat.h>

namespace conc = apmf::iface::com::amazon::kepler::concurrency;
namespace react = apmf::iface::com::amazon::kepler::uitoolkit::react;
namespace rt = apmf::iface::com::amazon::kepler::runtime;
namespace view = apmf::iface::com::amazon::kepler::uitoolkit::view;
namespace m = apmf::method;

namespace myTM {
namespace {
// Perto de 2 s: bem mais que a montagem de uma tela.
constexpr int kTentativas = 120;

struct Pendente {
    uint32_t foco;
    uint32_t repouso;
    int modo;
    uint64_t pedido;
};
// Só na thread de UI.
std::unordered_map<uint32_t, Pendente>& pendentes() {
    static auto* mapa = new std::unordered_map<uint32_t, Pendente>();
    return *mapa;
}

// O `id` de `useComponentInstance()` é o endereço da instância, em decimal. Não é documentado:
// o que não parecer um endereço vira nullptr, e o JS usa outro caminho.
rt::IComponentInstance* instanciaDoId(std::string const& id) {
    constexpr uintptr_t kMenorEndereco = 0x10000;
    uintptr_t endereco = 0;
    auto const fim = id.data() + id.size();
    auto const [ate, erro] = std::from_chars(id.data(), fim, endereco);
    if (erro != std::errc() || ate != fim) return nullptr;
    if (endereco < kMenorEndereco || endereco % alignof(void*) != 0) return nullptr;
    return reinterpret_cast<rt::IComponentInstance*>(endereco);
}

// O cache do sistema, o mesmo que o `clearDiskCache` do expo-image limpa. nullptr se não há.
apmf::Ptr<view::IImageCacheManager> cacheDeFotos() {
    auto componente = apmf::GetProcessObject()->tryGetComponent("/com.amazon.kepler.uitoolkit.view");
    auto modulo = componente ? componente.TryQueryInterface<view::IViewModule>() : nullptr;
    return modulo ? modulo->getImageCacheManager() : nullptr;
}

// Os dados do app: persistem entre aberturas e saem na desinstalação.
constexpr char const* kPastaFontes = "/data/fontes";

std::string caminhoDaFonte(std::string const& nome) {
    return std::string(kPastaFontes) + "/" + nome + ".ttf";
}

std::string deBase64(std::string const& texto) {
    std::string bytes;
    bytes.reserve(texto.size() / 4 * 3);
    uint32_t acumulado = 0;
    int bits = 0;
    for (char const c : texto) {
        int v;
        if (c >= 'A' && c <= 'Z') v = c - 'A';
        else if (c >= 'a' && c <= 'z') v = c - 'a' + 26;
        else if (c >= '0' && c <= '9') v = c - '0' + 52;
        else if (c == '+') v = 62;
        else if (c == '/') v = 63;
        else break;  // '=' encerra
        acumulado = (acumulado << 6) | static_cast<uint32_t>(v);
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            bytes.push_back(static_cast<char>((acumulado >> bits) & 0xFF));
        }
    }
    return bytes;
}

// Grava num temporário e renomeia: um arquivo pela metade nunca fica com o nome da fonte.
bool gravar(std::string const& caminho, std::string const& bytes) {
    auto const temporario = caminho + ".tmp";
    std::FILE* const f = std::fopen(temporario.c_str(), "wb");
    if (!f) return false;
    bool const escrito = std::fwrite(bytes.data(), 1, bytes.size(), f) == bytes.size();
    bool const fechado = std::fclose(f) == 0;
    return escrito && fechado && std::rename(temporario.c_str(), caminho.c_str()) == 0;
}
}  // namespace

FocoNativo::FocoNativo() : TM_API_NAMESPACE::KeplerTurboModule("FocoNativo") {
    try {
        auto const process = apmf::GetProcessObject();
        auto reactComponent = process->tryGetComponent("/com.amazon.kepler.uitoolkit.react");
        auto reactModule = reactComponent ? reactComponent.TryQueryInterface<react::IReactModule>() : nullptr;
        if (reactModule) uiManager_ = reactModule->getUIManager();

        auto concComponent = process->tryGetComponent("/com.amazon.kepler.concurrency");
        auto concModule = concComponent ? concComponent.TryQueryInterface<conc::IConcurrencyModule>() : nullptr;
        if (concModule) uiLoop_ = concModule->getDefaultAsyncLoop();
    } catch (std::exception const& e) {
        TMERROR(std::string("[FocoNativo] init: ") + e.what());
    }
    if (!uiManager_ || !uiLoop_) TMERROR("[FocoNativo] sem IUIManager ou IAsyncLoop: sem som e sem visual de foco");
    prepararSons();  // o stream fica pronto antes da primeira tecla
}

void FocoNativo::aggregateMethods(
    TM_API_NAMESPACE::MethodAggregator<TM_API_NAMESPACE::KeplerTurboModule>& methodAggregator) const noexcept {
    methodAggregator.addMethod("ligar", &FocoNativo::ligar);
    methodAggregator.addMethod("forcar", &FocoNativo::forcar);
    methodAggregator.addMethod("desligar", &FocoNativo::desligar);
    methodAggregator.addMethod("tocar", &FocoNativo::tocar);
    methodAggregator.addMethod("silenciar", &FocoNativo::silenciar);
    methodAggregator.addMethod("paraSegundoPlano", &FocoNativo::paraSegundoPlano);
    methodAggregator.addMethod("limparCacheDeFotos", &FocoNativo::limparCacheDeFotos);
    methodAggregator.addMethod("registrarFonte", &FocoNativo::registrarFonte);
    methodAggregator.addMethod("guardarFonte", &FocoNativo::guardarFonte);
}

// Fire-and-forget na thread de UI: a thread JS não espera nada.
void FocoNativo::postToUi(std::function<void()> task) {
    if (!uiLoop_ || !uiManager_) return;
    uiLoop_->submitDetached(apmf::Fn(
        [](m::name) -> apmf::detail::UniquePtr<apmf::detail::String> { return nullptr; },
        [task = std::move(task)](m::call, apmf::View<conc::IAsyncLoop>) -> apmf::Ptr<apmf::iface::com::amazon::apmf::IDataObject> {
            try {
                task();
            } catch (std::exception const& e) {
                TMERROR(std::string("[FocoNativo] ") + e.what());
            }
            return nullptr;
        }));
}

void FocoNativo::ligar(double tag, double focoTag, double repousoTag) {
    postToUi([this, t = static_cast<uint32_t>(tag), on = static_cast<uint32_t>(focoTag),
              off = static_cast<uint32_t>(repousoTag)]() {
        pendentes()[t] = Pendente{on, off, 0, ++pedidos_};
        montar(t, pedidos_, 0);
    });
}

// O pedido do JS pode chegar antes de as views existirem (os itens da abertura da tela), e o
// Vega não avisa quando elas montam: tenta de novo no quadro seguinte até existirem as três.
void FocoNativo::montar(uint32_t tag, uint64_t pedido, int tentativa) {
    auto it = pendentes().find(tag);
    if (it == pendentes().end() || it->second.pedido != pedido) return;  // desligado ou refeito
    apmf::Ptr<view::IView> focavel = uiManager_->tryGetViewFromTag(tag);
    apmf::Ptr<view::IView> foco = uiManager_->tryGetViewFromTag(it->second.foco);
    apmf::Ptr<view::IView> repouso = uiManager_->tryGetViewFromTag(it->second.repouso);
    if (focavel && foco && repouso) {
        int const modo = it->second.modo;
        pendentes().erase(it);
        // O módulo vive até o processo acabar: `this` vale dentro do listener.
        ligarFocavel(tag, focavel, foco, repouso, [this](double aviso) { emit("FocoNativo", aviso); });
        forcarDesenho(tag, modo);
    } else if (tentativa < kTentativas) {
        std::thread([this, tag, pedido, tentativa]() {
            std::this_thread::sleep_for(std::chrono::milliseconds(16));
            postToUi([this, tag, pedido, tentativa]() { montar(tag, pedido, tentativa + 1); });
        }).detach();
    } else {
        pendentes().erase(it);
        TMERROR("[FocoNativo] view " + std::to_string(tag) + " nunca montou");
    }
}

void FocoNativo::forcar(double tag, double modo) {
    postToUi([t = static_cast<uint32_t>(tag), md = static_cast<int>(modo)]() {
        auto it = pendentes().find(t);
        if (it != pendentes().end()) it->second.modo = md;
        else forcarDesenho(t, md);
    });
}

void FocoNativo::desligar(double tag) {
    postToUi([t = static_cast<uint32_t>(tag)]() {
        pendentes().erase(t);
        desligarFocavel(t);
    });
}

// Os dois abaixo não tocam em view: valem na hora, sem passar pela UI.
void FocoNativo::tocar(std::string som) { tocarPorNome(som); }
void FocoNativo::silenciar(double ms) { silenciarDirecional(static_cast<int>(ms)); }

// Também não toca em view. true: o pedido foi feito; quem confirma a saída é o estado do app.
bool FocoNativo::paraSegundoPlano(std::string idInstancia) {
    try {
        auto* const endereco = instanciaDoId(idInstancia);
        if (!endereco) return false;
        auto const instancia = apmf::View<rt::IComponentInstance>::UnsafeSteal(endereco);  // só empresta
        auto const interativa = instancia.TryQueryInterface<rt::IInteractiveComponentInstance>();
        if (!interativa) return false;
        interativa->requestBack();
        return true;
    } catch (std::exception const& e) {
        TMERROR(std::string("[FocoNativo] paraSegundoPlano: ") + e.what());
        return false;
    }
}

void FocoNativo::limparCacheDeFotos() {
    postToUi([]() {
        if (auto const cache = cacheDeFotos()) cache->clear(view::CacheType::PERSISTENT);
        else TMERROR("[FocoNativo] sem cache de fotos");
    });
}

// Na thread JS, sem passar pela UI, como o expo-font: o registro não toca em view.
bool FocoNativo::registrarFonte(std::string nome) {
    try {
        auto const caminho = caminhoDaFonte(nome);
        struct stat info;
        if (::stat(caminho.c_str(), &info) != 0 || info.st_size == 0) return false;
        auto componente = apmf::GetProcessObject()->tryGetComponent("/com.amazon.kepler.uitoolkit.react");
        auto modulo = componente ? componente.TryQueryInterface<react::IReactModule2>() : nullptr;
        if (!modulo) return false;
        modulo->getTypefaceRegistry()->registerTypeface(nome, "file://" + caminho);
        return true;
    } catch (std::exception const& e) {
        TMERROR(std::string("[FocoNativo] registrarFonte: ") + e.what());
        return false;
    }
}

bool FocoNativo::guardarFonte(std::string nome, std::string base64) {
    ::mkdir(kPastaFontes, 0700);  // já existir não é erro
    auto const bytes = deBase64(base64);
    return !bytes.empty() && gravar(caminhoDaFonte(nome), bytes) && registrarFonte(nome);
}
}  // namespace myTM
