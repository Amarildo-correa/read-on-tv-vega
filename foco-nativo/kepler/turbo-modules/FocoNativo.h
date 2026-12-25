#ifndef FOCONATIVO_TURBOMODULE_H
#define FOCONATIVO_TURBOMODULE_H

#include "Kepler/turbomodule/KeplerTurboModule.h"
#include <apmf/apmf_base.h>
#include <apmf/process.h>
#include <apmf/ptr.h>

#include <apmf/iface/com/amazon/kepler/concurrency/IAsyncLoop.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/react/IUIManager.h>

#include <cstdint>
#include <functional>
#include <string>

#define TM_API_NAMESPACE com::amazon::kepler::turbomodule

namespace myTM {
// Sons das teclas e visual de foco, sem passar pelo JS a cada tecla. O JS registra cada
// focável uma vez; todo acesso a IView roda na thread de UI, agendado sem bloquear a thread JS.
class FocoNativo : public TM_API_NAMESPACE::KeplerTurboModule {
public:
    FocoNativo();

    void aggregateMethods(
        TM_API_NAMESPACE::MethodAggregator<TM_API_NAMESPACE::KeplerTurboModule>& methodAggregator) const noexcept;

    // JS -> C++. Todos retornam na hora.
    void ligar(double tag, double focoTag, double repousoTag);
    void forcar(double tag, double modo);
    void desligar(double tag);
    void tocar(std::string som);
    void silenciar(double ms);
    bool paraSegundoPlano(std::string idInstancia);
    void limparCacheDeFotos();
    bool registrarFonte(std::string nome);
    bool guardarFonte(std::string nome, std::string base64);

private:
    void postToUi(std::function<void()> task);
    void montar(uint32_t tag, uint64_t pedido, int tentativa);

    apmf::Ptr<apmf::iface::com::amazon::kepler::concurrency::IAsyncLoop> uiLoop_;
    apmf::Ptr<apmf::iface::com::amazon::kepler::uitoolkit::react::IUIManager> uiManager_;
    uint64_t pedidos_ = 0;  // só na thread de UI
};
}  // namespace myTM
#endif  // FOCONATIVO_TURBOMODULE_H
