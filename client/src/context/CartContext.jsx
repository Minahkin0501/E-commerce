import { createContext, useContext, useEffect, useMemo, useState } from 'react';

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
      add(product, qty = 1) {
        setItems((cur) => {
          const found = cur.find((i) => i.productId === product._id);
          const max = product.stock ?? 99;
          if (found) return cur.map((i) => (i === found ? { ...i, qty: Math.min(i.qty + qty, max) } : i));
          return [
            ...cur,
            {
              productId: product._id,
              name: product.name,
              price: product.price,
              image: product.images?.[0] || '',
              stock: product.stock,
              qty: Math.min(qty, max),
            },
          ];
        });
      },
      setQty(productId, qty) {
        setItems((cur) =>
          cur.map((i) => (i.productId === productId ? { ...i, qty: Math.max(1, Math.min(qty, i.stock ?? 99)) } : i))
        );
      },
      remove: (productId) => setItems((cur) => cur.filter((i) => i.productId !== productId)),
      clear: () => setItems([]),
    }),
    [items]
  );

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}
