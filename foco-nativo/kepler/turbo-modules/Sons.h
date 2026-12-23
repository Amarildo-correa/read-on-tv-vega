#ifndef FOCONATIVO_SONS_H
#define FOCONATIVO_SONS_H

#include <string_view>

namespace myTM {
// Sons próprios do app. Podem ser chamados de qualquer thread.
enum class Som { Direcional, Ok, Voltar, Menu, Borda, Aviso };

// Cria a thread de áudio e os tocadores (ISoundPlayer).
void prepararSons();
void tocar(Som som);
// "aviso", "borda", "voltar", "menu", "ok" ou "direcional".
void tocarPorNome(std::string_view nome);
// Por `ms`, a chegada do foco não soa: é o app que o está levando, não o direcional.
void silenciarDirecional(int ms);
}  // namespace myTM
#endif
