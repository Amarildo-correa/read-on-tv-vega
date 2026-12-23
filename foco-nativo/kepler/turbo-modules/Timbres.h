#ifndef FOCONATIVO_TIMBRES_H
#define FOCONATIVO_TIMBRES_H

// Tema "mecânico": estalos de teclado mecânico, secos e curtos para não cansar, e o OK como o
// clique do botão esquerdo do mouse (aperta e solta). Só C++ padrão, sem nada do Vega: dá
// para gerar os WAV no PC e ouvir.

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
constexpr int kSons = 6;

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

// Queda exponencial até 0,001, com subida em `ataque` ms e sem estalo no fim.
inline double queda(int i, int total, double ataque) {
    double const subida = std::min(1.0, double(i) / std::max(1, amostras(ataque)));
    double const fim = std::min(1.0, double(total - 1 - i) / amostras(3));
    return subida * fim * std::exp(-6.9 * i / total);
}

// Senoide que desliza de `de` a `ate` Hz em escala exponencial.
inline void seno(Onda& onda, double inicio, double ms, double de, double ate, double volume, double ataque = 1) {
    int const comeco = amostras(inicio);
    int const total = amostras(ms);
    double fase = 0;
    for (int i = 0; i < total; i++) {
        fase += kDoisPi * de * std::pow(ate / de, double(i) / total) / kRate;
        onda.at(comeco + i) += std::sin(fase) * queda(i, total, ataque) * volume;
    }
}

// Ruído por um passa-banda (biquad) em `freq` Hz com ressonância `q`: o estalo de uma tecla.
// A semente é fixa, então o som é sempre o mesmo.
inline void banda(Onda& onda, double inicio, double ms, double freq, double q, double volume,
                  uint32_t semente = 0x2545F491u) {
    int const comeco = amostras(inicio);
    int const total = amostras(ms);
    double const w = kDoisPi * freq / kRate, alfa = std::sin(w) / (2 * q), a0 = 1 + alfa;
    double const b0 = alfa / a0, a1 = -2 * std::cos(w) / a0, a2 = (1 - alfa) / a0;
    double x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (int i = 0; i < total; i++) {
        semente = semente * 1664525u + 1013904223u;
        double const x = double(semente >> 8) / double(1u << 23) - 1.0;
        double const y = b0 * (x - x2) - a1 * y1 - a2 * y2;
        x2 = x1, x1 = x, y2 = y1, y1 = y;
        // O ganho compensa a energia que a banda estreita joga fora.
        onda.at(comeco + i) += y * std::sqrt(q) * 2 * queda(i, total, 0.3) * volume;
    }
}

// O microswitch do botão do mouse: impulso seco, a lâmina de metal vibrando (agudo) e o
// plástico da carcaça (corpo).
inline void microswitch(Onda& onda, double inicio, double agudo, double corpo, double volume, uint32_t semente) {
    int const c = amostras(inicio);
    onda.at(c) += 0.35 * volume, onda.at(c + 1) -= 0.25 * volume, onda.at(c + 2) += 0.1 * volume;
    banda(onda, inicio, 4, agudo, 5, volume, semente);
    seno(onda, inicio, 6, agudo * 0.62, agudo * 0.58, 0.35 * volume, 0.1);
    seno(onda, inicio, 14, corpo, corpo * 0.9, 0.3 * volume, 0.2);
}

// Um "trim" da campainha de bicicleta: o martelinho bate 9 vezes, a cada 32 ms, na cúpula de
// metal. Os parciais não são harmônicos, e o par quase igual faz o tremido do sino. A última
// batida soa mais tempo.
inline void trim(Onda& onda, double inicio) {
    constexpr int kBatidas = 9;
    for (int i = 0; i < kBatidas; i++) {
        double const t = inicio + 32 * i;
        double const ms = i == kBatidas - 1 ? 420 : 110;
        double const v = i % 2 == 0 ? 1.0 : 0.8;
        seno(onda, t, ms, 2093, 2093, 1.0 * v, 0.3);
        seno(onda, t, ms, 2127, 2127, 0.7 * v, 0.3);
        seno(onda, t, ms * 0.7, 3492, 3492, 0.5 * v, 0.3);
        seno(onda, t, ms * 0.5, 5274, 5274, 0.35 * v, 0.2);
        seno(onda, t, ms * 0.3, 7040, 7040, 0.2 * v, 0.2);
        banda(onda, t, 4, 6000, 3, 0.25 * v);  // o choque do metal
    }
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

// Na ordem de `Som`. Os do controle têm no máximo 120 ms; o aviso, 1,2 s.
inline std::array<std::vector<int16_t>, kSons> gerarTodos() {
    using namespace timbres;

    // Direcional: uma tecla mecânica, aguda e curtíssima. O silêncio no começo é para o som não
    // sumir no VVD.
    Onda direcional(amostras(50));
    banda(direcional, 12, 25, 3500, 8, 1.0);

    // OK: o botão esquerdo do mouse. Aperta e, 65 ms depois, solta: mais agudo e mais fraco.
    Onda ok(amostras(90));
    microswitch(ok, 0, 4500, 1600, 1.0, 0x2545F491u);
    microswitch(ok, 65, 5800, 2000, 0.6, 0x9E3779B9u);

    // Voltar: uma tecla grande e grave, descendo e subindo.
    Onda voltar(amostras(100));
    banda(voltar, 0, 35, 1800, 6, 1.0);
    seno(voltar, 0, 40, 190, 130, 0.7);
    banda(voltar, 65, 25, 2400, 6, 0.4);

    // Menu: duas teclas, a segunda mais aguda.
    Onda menu(amostras(100));
    banda(menu, 0, 30, 2200, 7, 1.0);
    banda(menu, 45, 30, 3300, 7, 0.8);

    // Borda: um toque grave.
    Onda borda(amostras(80));
    tom(borda, 0, 80, 220, 170, 1.0, 4);

    // Aviso (notificação): campainha de bicicleta, "trim-trim".
    Onda aviso(amostras(1150));
    trim(aviso, 12);
    trim(aviso, 430);

    // O volume é do comando, não do timbre: o direcional baixo e o OK alto.
    return {pcm(direcional, 0.22), pcm(ok, 0.85), pcm(voltar, 0.51), pcm(menu, 0.41), pcm(borda, 0.25), pcm(aviso, 0.85)};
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
