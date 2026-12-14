#ifndef FOCONATIVO_FOCAVEIS_H
#define FOCONATIVO_FOCAVEIS_H

#include <apmf/ptr.h>
#include <apmf/iface/com/amazon/kepler/uitoolkit/view/IView.h>

#include <cstdint>
#include <functional>

namespace myTM {
// Tudo aqui só na thread de UI.
using View = apmf::detail::Ptr<apmf::iface::com::amazon::kepler::uitoolkit::view::IView>;

// Recebe o tag, positivo quando a view ganha o foco e negativo quando perde.
using AvisarFoco = std::function<void(double)>;

// Escuta o foco e as teclas OK, Menu e Voltar da view. (Na view raiz nenhuma tecla chega.)
// Com foco aparece `foco`; sem foco, `repouso`.
void ligarFocavel(uint32_t tag, View const& focavel, View const& foco, View const& repouso, AvisarFoco avisar);
// 0: segue o foco; 1: sempre repouso; 2: sempre foco.
void forcarDesenho(uint32_t tag, int modo);
void desligarFocavel(uint32_t tag);
}  // namespace myTM
#endif
