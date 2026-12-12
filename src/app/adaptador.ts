import type {CarouselRenderInfo} from '@amazon-devices/vega-carousel';

/** `dataAdapter` do Carousel para uma lista de itens com `id`. */
export function criarAdaptador<T extends {id: string}>(itens: readonly T[]) {
  return {
    getItem: (i: number): T | undefined => itens[i],
    getItemCount: () => itens.length,
    getItemKey: (info: CarouselRenderInfo<T>) => info.item.id,
    notifyDataError: () => false,
  };
}
