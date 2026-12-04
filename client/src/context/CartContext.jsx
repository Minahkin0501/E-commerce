import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { lineKey } from '../utils';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

const KEY = 'mc_cart_v1';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* storage may be unavailable (private mode) */
    }
  }, [items]);

  const api = useMemo(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotal: items.reduce((s, i) => s + i.price * i.qty, 0),
      // stock is shared by all sizes and colours of a product
      add(product, qty = 1, { size = '', color = '' } = {}) {
        const line = { productId: product._id, size, color };
        const key = lineKey(line);
        setItems((cur) => {
          const found = cur.find((i) => lineKey(i) === key);
          const others = cur.filter((i) => i.productId === product._id && i !== found).reduce((n, i) => n + i.qty, 0);
          const max = (product.stock ?? 99) - others;
          if (max < 1) return cur;
          if (found) return cur.map((i) => (i === found ? { ...i, stock: product.stock, qty: Math.min(i.qty + qty, max) } : i));
          return [...cur, { ...line, name: product.name, price: product.price, image: product.images?.[0] || '', stock: product.stock, qty: Math.min(qty, max) }];
        });
      },
      setQty(key, qty) {
        setItems((cur) =>
          cur.map((i) => {
            if (lineKey(i) !== key) return i;
            const others = cur.filter((o) => o.productId === i.productId && o !== i).reduce((n, o) => n + o.qty, 0);
            return { ...i, qty: Math.max(1, Math.min(qty, (i.stock ?? 99) - others)) };
          })
        );
      },
      remove: (key) => setItems((cur) => cur.filter((i) => lineKey(i) !== key)),
      clear: () => setItems([]),
    }),
    [items]
  );

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}
