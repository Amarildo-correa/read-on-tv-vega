#ifndef FOCONATIVO_TIMBRES_H
#define FOCONATIVO_TIMBRES_H

// Tema "navegador": os sons de um portal de notícias aberto no computador (mouse e
// teclado), secos e curtos para não cansar. Só C++ padrão, sem nada do Vega: dá para
// gerar os WAV no PC e ouvir.

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <stdexcept>
#include <string>
#include <vector>

namespace myTM {
constexpr int kRate = 48000;
constexpr int kSons = 5;

namespace timbres {
constexpr double kDoisPi = 6.283185307179586;

using Onda = std::vector<double>;

inline int amostras(double ms) { return static_cast<int>(kRate * ms / 1000.0); }

// Sobe em `ataque` ms, cai exponencialmente e chega a zero no fim (sem estalo).
inline double envelope(int i, int total, double ataque) {
    double const subida = std::min(1.0, double(i) / amostras(ataque));
    double const fim = std::min(1.0, double(total - 1 - i) / amostras(3));
    return subida * fim * std::exp(-4.0 * i / total);
}

// Senoide que desliza de `de` a `ate` Hz: o corpo de um clique ou de um "pop".
inline void tom(Onda& onda, double inicio, double ms, double de, double ate, double volume, double ataque = 2) {
    int const comeco = amostras(inicio);
    int const total = amostras(ms);
    double fase = 0;
    for (int i = 0; i < total; i++) {
        fase += kDoisPi * (de + (ate - de) * i / total) / kRate;
        onda.at(comeco + i) += std::sin(fase) * envelope(i, total, ataque) * volume;
    }
}

// Ruído entre `grave` Hz e um corte que vai de `de` a `ate` Hz: o atrito de um botão ou de uma
// folha. A semente é fixa, então o som é sempre o mesmo.
inline void ruido(Onda& onda, double inicio, double ms, double de, double ate, double volume, double ataque = 0.5,
                  double grave = 400) {
    int const comeco = amostras(inicio);
    int const total = amostras(ms);
    uint32_t semente = 0x2545F491u;
    double baixa1 = 0, baixa2 = 0, fundo = 0;
    double const alfaGrave = 1.0 - std::exp(-kDoisPi * grave / kRate);
    for (int i = 0; i < total; i++) {
        semente = semente * 1664525u + 1013904223u;
        double const branco = double(semente >> 8) / double(1u << 23) - 1.0;
        double const alfa = 1.0 - std::exp(-kDoisPi * (de + (ate - de) * i / total) / kRate);
        baixa1 += alfa * (branco - baixa1);
        baixa2 += alfa * (baixa1 - baixa2);
        fundo += alfaGrave * (baixa2 - fundo);
        onda.at(comeco + i) += (baixa2 - fundo) * envelope(i, total, ataque) * volume;
    }
}

// Um estalo do botão do mouse: atrito, ressonância do plástico e o corpo grave.
inline void estalo(Onda& onda, double inicio, double ressonancia, double volume) {
    ruido(onda, inicio, 7, 3200, 2400, 1.4 * volume);
    tom(onda, inicio, 9, ressonancia, ressonancia * 0.85, 0.5 * volume, 0.3);
    tom(onda, inicio, 20, 340, 240, 0.5 * volume, 0.5);
}

// Um dente da roda do mouse: seco, quase só atrito.
inline void dente(Onda& onda, double inicio, double volume) {
    ruido(onda, inicio, 6, 3000, 1800, 1.4 * volume);
    tom(onda, inicio, 7, 1100, 900, 0.4 * volume, 0.3);
    tom(onda, inicio, 12, 280, 220, 0.3 * volume, 0.5);
}

// Uma tecla grande do teclado: mais grave e mais longa que o botão do mouse.
inline void teclado(Onda& onda, double inicio, double ressonancia, double volume) {
    ruido(onda, inicio, 18, 2200, 800, 1.2 * volume, 0.5, 200);
    tom(onda, inicio, 14, ressonancia, ressonancia * 0.8, 0.4 * volume, 0.3);
    tom(onda, inicio, 35, 210, 150, 0.6 * volume, 0.5);
}

// Ajusta o pico para `pico` (0 a 1 da escala) e converte para PCM de 16 bits.
inline std::vector<int16_t> pcm(Onda const& onda, double pico) {
    double maior = 0;
    for (double v : onda) maior = std::max(maior, std::fabs(v));
    std::vector<int16_t> saida;
    saida.reserve(onda.size());
    for (double v : onda) saida.push_back(static_cast<int16_t>(std::lround(v / maior * pico * 32767)));
    return saida;
}
}  // namespace timbres

// Na ordem de `Som`. No máximo 120 ms cada.
inline std::array<std::vector<int16_t>, kSons> gerarTodos() {
    using namespace timbres;

    // Direcional: a roda do mouse rolando a página. O silêncio no começo e o segundo dente são
    // para o som não sumir no VVD.
    Onda direcional(amostras(65));
    dente(direcional, 12, 1.0);
    dente(direcional, 42, 0.7);

    // OK: clique do mouse, o botão descendo e voltando.
    Onda ok(amostras(100));
    estalo(ok, 0, 1500, 1.0);
    estalo(ok, 75, 1900, 0.6);

    // Voltar: a tecla Backspace, descendo e subindo.
    Onda voltar(amostras(120));
    teclado(voltar, 0, 650, 1.0);
    teclado(voltar, 80, 850, 0.45);

    // Menu: clique do botão direito, mais grave que o do OK.
    Onda menu(amostras(100));
    estalo(menu, 0, 900, 1.0);
    estalo(menu, 60, 1100, 0.7);

    // Borda: um toque grave.
    Onda borda(amostras(80));
    tom(borda, 0, 80, 220, 170, 1.0, 4);

    return {pcm(direcional, 0.3), pcm(ok, 0.45), pcm(voltar, 0.4), pcm(menu, 0.4), pcm(borda, 0.25)};
}

namespace timbres {
inline void escrever32(std::FILE* f, uint32_t v) {
    uint8_t const b[4] = {uint8_t(v), uint8_t(v >> 8), uint8_t(v >> 16), uint8_t(v >> 24)};
    std::fwrite(b, 1, 4, f);
}
inline void escrever16(std::FILE* f, uint16_t v) {
    uint8_t const b[2] = {uint8_t(v), uint8_t(v >> 8)};
    std::fwrite(b, 1, 2, f);
}
}  // namespace timbres

// O ISoundPlayer toca arquivo: grava o PCM como WAV (48 kHz, mono, 16 bits).
inline void gravarWav(std::string const& caminho, std::vector<int16_t> const& pcm) {
    using timbres::escrever16;
    using timbres::escrever32;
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
}  // namespace myTM
#endif
