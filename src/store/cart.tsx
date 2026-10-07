import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'savora.cart.v1';

export type CartLine = {
  key: string;
  menuItemId: string;
  name: string;
  image: string;
  quantity: number;
  sizeId?: string;
  sizeName?: string;
  addonIds: string[];
  addonSummary: string;
  unitPrice: number;
  notes?: string;
};

type CartContextValue = {
  ready: boolean;
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (line: Omit<CartLine, 'key' | 'quantity'> & { quantity?: number }) => void;
  setQty: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function lineKey(
  menuItemId: string,
  sizeId?: string,
  addonIds: string[] = [],
) {
  return `${menuItemId}|${sizeId ?? ''}|${[...addonIds].sort().join(',')}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(KEY)
      .then(raw => {
        if (alive && raw) {
          const parsed = JSON.parse(raw) as CartLine[];
          if (Array.isArray(parsed)) {
            setLines(parsed);
          }
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) {
          setReady(true);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }
    AsyncStorage.setItem(KEY, JSON.stringify(lines)).catch(() => undefined);
  }, [lines, ready]);

  const add = useCallback<CartContextValue['add']>(line => {
    const key = lineKey(line.menuItemId, line.sizeId, line.addonIds);
    const quantity = line.quantity ?? 1;
    setLines(current => {
      const existing = current.find(entry => entry.key === key);
      if (existing) {
        return current.map(entry =>
          entry.key === key
            ? { ...entry, quantity: Math.min(99, entry.quantity + quantity) }
            : entry,
        );
      }
      return [...current, { ...line, key, quantity }];
    });
  }, []);

  const setQty = useCallback((key: string, quantity: number) => {
    setLines(current =>
      quantity <= 0
        ? current.filter(entry => entry.key !== key)
        : current.map(entry =>
            entry.key === key
              ? { ...entry, quantity: Math.min(99, quantity) }
              : entry,
          ),
    );
  }, []);

  const remove = useCallback((key: string) => {
    setLines(current => current.filter(entry => entry.key !== key));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartContextValue>(() => {
    const count = lines.reduce((sum, line) => sum + line.quantity, 0);
    const subtotal = lines.reduce(
      (sum, line) => sum + line.unitPrice * line.quantity,
      0,
    );
    return { ready, lines, count, subtotal, add, setQty, remove, clear };
  }, [ready, lines, add, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) {
    throw new Error('useCart must be used within CartProvider');
  }
  return value;
}
