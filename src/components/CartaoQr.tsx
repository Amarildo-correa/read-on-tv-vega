import 'fast-text-encoding'; // a biblioteca do QR pede o TextEncoder (problema conhecido no Vega)
import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import QRCode from '@amazon-devices/react-native-qrcode-svg';
import {cor, fonte, geo, tipo} from '../theme/tokens';

interface Props {
  url: string;
  titulo: string;
  legenda: string;
  /** Endereço para digitar, sem `https://`. */
  endereco: string;
}

/**
 * QR code para continuar no celular, como nas TVs: quadro branco com margem (a zona de
 * silêncio, sem a qual muita câmera não lê) e, embaixo, o título e o endereço para quem não
 * tem câmera. Alinhado à esquerda e sem foco.
 */
export function CartaoQr({url, titulo, legenda, endereco}: Props) {
  return (
    <View style={estilos.cartao}>
      <View style={estilos.quadro}>
        <QRCode
          value={url}
          size={geo.qr.quadro - geo.qr.margem * 2}
          color={cor.qrTinta}
          backgroundColor={cor.qrFundo}
          ecl="M"
          testID="qr"
        />
      </View>
      <Text style={estilos.titulo}>{titulo}</Text>
      <Text style={estilos.legenda}>{legenda}</Text>
      <Text style={estilos.endereco}>{endereco}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  cartao: {alignItems: 'flex-start'},
  quadro: {
    width: geo.qr.quadro,
    height: geo.qr.quadro,
    padding: geo.qr.margem,
    backgroundColor: cor.qrFundo,
  },
  titulo: {
    ...tipo.apoio,
    fontFamily: fonte.semi,
    color: cor.tinta,
    marginTop: geo.qr.vaoTexto,
    includeFontPadding: false,
  },
  legenda: {
    ...tipo.legenda,
    fontFamily: fonte.media,
    color: cor.suave,
    marginTop: geo.qr.vaoLegenda,
    includeFontPadding: false,
  },
  endereco: {
    ...tipo.legenda,
    fontFamily: fonte.semi,
    color: cor.tinta,
    includeFontPadding: false,
  },
});
