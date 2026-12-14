#include "Focaveis.h"
#include "Sons.h"

#include <Kepler/turbomodule/TMLog.h>
#include <apmf/fn.h>
#include <apmf/process.h>
#include <apmf/iface/com/amazon/apmf/ISubscription.h>
#include <apmf/iface/com/amazon/kepler/input/events/KeyStateEvent.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IBackEventListener.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IFocusChangeListener.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IFocusManager.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IFocusState.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IKeyEventListener.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IUIKeyEvent.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IViewModule.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IWindowEventDispatcher.h>

#include <string_view>
#include <unordered_map>

namespace input = apmf::iface::com::amazon::kepler::input::events;
namespace view = apmf::iface::com::amazon::kepler::uitoolkit::view;
namespace m = apmf::method;

namespace myTM {
namespace {
struct Focavel {
    View view;
    apmf::detail::Ptr<apmf::iface::com::amazon::apmf::ISubscription> tecla;
    apmf::detail::Ptr<apmf::iface::com::amazon::apmf::ISubscription> foco;
    View camadaFoco;
    View camadaRepouso;
    bool focado = false;
    int modo = 0;
};

std::unordered_map<uint32_t, Focavel>& focaveis() {
    static auto* mapa = new std::unordered_map<uint32_t, Focavel>();
    return *mapa;
}

view::IFocusManager* gerenteFoco() {
    static apmf::detail::Ptr<view::IFocusManager>* gerente = nullptr;
    if (!gerente) {
        auto componente = apmf::GetProcessObject()->tryGetComponent("/com.amazon.kepler.uitoolkit.view");
        auto modulo = componente ? componente.TryQueryInterface<view::IViewModule>() : nullptr;
        if (!modulo) return nullptr;
        gerente = new apmf::detail::Ptr<view::IFocusManager>(modulo->makeFocusManager());
    }
    return gerente->get();
}

void desenhar(Focavel const& f) {
    if (!f.camadaFoco || !f.camadaRepouso) return;
    bool const comFoco = f.modo == 2 || (f.modo == 0 && f.focado);
    f.camadaFoco->setOpacity(comFoco ? 1.f : 0.f);
    f.camadaRepouso->setOpacity(comFoco ? 0.f : 1.f);
}

// Voltar não chega ao listener de tecla: usa o listener de "back" da janela. Toca em
// isEnabled() e responde false, para não consumir o Voltar do app.
void escutarVoltar(view::IView* anexada) {
    static apmf::detail::Ptr<apmf::iface::com::amazon::apmf::ISubscription> assinatura;
    if (assinatura) return;
    auto despachante = anexada->getWindowEventDispatcher();
    if (!despachante) return;  // view ainda sem janela: tenta no próximo registro
    assinatura = despachante->addBackEventListener(apmf::Fn(
        [](m::onBackEvent) {},
        [](m::isEnabled) -> bool {
            tocar(Som::Voltar);
            return false;
        }));
}
}  // namespace

void ligarFocavel(uint32_t tag, View const& focavel, View const& foco, View const& repouso, AvisarFoco avisar) {
    desligarFocavel(tag);
    escutarVoltar(focavel.get());
    auto& f = focaveis()[tag];
    f.view = focavel;
    f.camadaFoco = foco;
    f.camadaRepouso = repouso;
    // As setas não chegam aos itens do Carousel: o som e o visual seguem a mudança de foco,
    // que vale para qualquer focável.
    if (auto* gerente = gerenteFoco()) {
        f.foco = gerente->addFocusChangeListener(focavel, apmf::Fn(
            [tag, avisar](m::onFocusChanged, apmf::View<view::IView>, bool ganhou) {
                auto it = focaveis().find(tag);
                if (it == focaveis().end()) return;
                it->second.focado = ganhou;
                desenhar(it->second);
                if (ganhou) tocar(Som::Direcional);
                avisar(ganhou ? double(tag) : -double(tag));
            }));
        // Pode já ter o foco, antes de o listener existir: o JS também precisa saber.
        f.focado = gerente->getFocusState()->isFocused(focavel);
        if (f.focado) avisar(double(tag));
    } else {
        TMERROR("[FocoNativo] sem IFocusManager: sem visual de foco");
    }
    desenhar(f);
    f.tecla = focavel->addKeyEventListener(apmf::Fn(
        [](m::onKeyEvent, apmf::View<view::IView>, apmf::View<view::IUIKeyEvent> evento) {
            auto tecla = evento->getKeyStateEvent();
            // OK e Menu soam na soltura.
            if (!tecla || tecla->state() != input::KeyState::UP) return;
            auto const codigo = tecla->keyCode();
            std::string_view const nome(codigo.value.data(), codigo.value.size());  // sem alocar
            if (nome == "ENTER" || nome == "SELECT" || nome == "OK" || nome == "KPENTER") tocar(Som::Ok);
            else if (nome == "MENU" || nome == "CONTEXT_MENU") tocar(Som::Menu);
        }));
}

void forcarDesenho(uint32_t tag, int modo) {
    auto it = focaveis().find(tag);
    if (it == focaveis().end()) return;
    it->second.modo = modo;
    desenhar(it->second);
}

void desligarFocavel(uint32_t tag) {
    auto it = focaveis().find(tag);
    if (it == focaveis().end()) return;
    if (it->second.tecla) it->second.tecla->unsubscribe();
    if (it->second.foco) it->second.foco->unsubscribe();
    focaveis().erase(it);
}
}  // namespace myTM
