import type { MenuItem } from '../api/types';
import { SITE_URL } from '../api/client';

export function money(cents: number, symbol = '$') {
  const amount = Number.isFinite(cents) ? cents : 0;
  return `${symbol}${(amount / 100).toFixed(2)}`;
}

export function labelize(value: string) {
  return value
    .replace(/-/g, ' ')
    .replace(/\b\w/g, letter => letter.toUpperCase());
}

export function imageUri(src?: string | null) {
  if (!src) {
    return null;
  }
  if (src.startsWith('http://') || src.startsWith('https://')) {
    return src;
  }
  if (src.startsWith('/')) {
    return `${SITE_URL}${src}`;
  }
  return src;
}

export function unitPrice(
  item: MenuItem,
  sizeId?: string,
  addonIds: string[] = [],
) {
  const size = item.sizes.find(entry => entry.id === sizeId);
  const addons = item.addons.filter(entry => addonIds.includes(entry.id));
  let price =
    item.basePrice +
    (size?.priceModifier ?? 0) +
    addons.reduce((sum, addon) => sum + addon.price, 0);
  if (item.discountPercent) {
    price = Math.round(price * (1 - item.discountPercent / 100));
  }
  return price;
}

export function when(value?: string) {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const testimonials = [
  {
    name: 'Emily Richardson',
    role: 'Food Blogger',
    text: 'The truffle mushroom soup is absolutely divine. Best restaurant ordering experience I have had — fast, accurate, and beautifully presented.',
  },
  {
    name: 'Michael Torres',
    role: 'Regular Customer',
    text: 'Real-time order tracking is a game changer. I love watching my food go from kitchen to table. The wagyu steak never disappoints.',
  },
  {
    name: 'Sarah Kim',
    role: 'Local Guide',
    text: 'Seamless delivery, incredible flavors, and the app makes reordering my favorites effortless. Savora has become our go-to spot.',
  },
];

export const fallbackSettings = {
  name: 'Savora',
  tagline: 'Modern Restaurant Order Management',
  email: 'hello@savora.com',
  supportEmail: 'orders@savora.com',
  phone: '+92 (92) 333-9909113',
  address: '123 Culinary Avenue, Food District, NY 10001',
  currency: 'usd',
  currencySymbol: '$',
  taxRate: 0.08,
  deliveryFee: 499,
  freeDeliveryThreshold: 3500,
  openingHours: 'Mon–Sun: 10:00 AM – 11:00 PM',
};
