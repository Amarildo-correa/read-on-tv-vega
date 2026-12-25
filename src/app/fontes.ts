import {useEffect, useState} from 'react';
import {prepararFontes} from '../services/fontes';

/** Quanto o app espera as fontes antes de se desenhar com a do sistema. */
const ESPERA = 3000;

/**
 * true quando dá para desenhar o app. O texto já desenhado não troca de fonte: por isso o app
 * espera (por baixo da splash). Se a rede demorar, a Inter vale a partir da próxima abertura.
 */
export function useFontes(): boolean {
  const [prontas, setProntas] = useState(false);

  useEffect(() => {
    const liberar = () => setProntas(true);
    const espera = setTimeout(liberar, ESPERA);
    prepararFontes().then(liberar);
    return () => clearTimeout(espera);
  }, []);

  return prontas;
}
