import type { Order } from '../api/types';

let remembered: Order | null = null;

export function rememberOrder(order: Order) {
  remembered = order;
}

export function rememberedOrder(id: string) {
  return remembered?.id === id ? remembered : null;
}
