// The cart is needed by the navbar (badge), home page (Add button), cart and checkout pages.
// React Context lets all of them share one cart without passing props through every level.
import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { MAX_QUANTITY_PER_ITEM } from '../utils/constants';

const STORAGE_KEY = 'marketplace-cart';
const CartContext = createContext(null);

// WHY localStorage: the cart survives a page refresh. try/catch because storage can be
// blocked (private mode) or contain corrupted text; the app must still work.
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

// The most one customer can buy of a product: our per-item limit or what is in stock.
const maxFor = (item) => Math.min(MAX_QUANTITY_PER_ITEM, item.stockQuantity);

// WHY a reducer: every cart change is one named action in one place, which is easy to read and test.
function cartReducer(items, action) {
  switch (action.type) {
    case 'add': {
      const { product } = action;
      const existing = items.find((i) => i.productId === product.id);
      if (existing) {
        return items.map((i) =>
          i.productId === product.id ? { ...i, quantity: Math.min(i.quantity + 1, maxFor(i)) } : i
        );
      }
      return [
        ...items,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          imageUrl: product.imageUrl,
          stockQuantity: product.stockQuantity,
          quantity: 1,
        },
      ];
    }
    case 'increase':
      return items.map((i) =>
        i.productId === action.productId ? { ...i, quantity: Math.min(i.quantity + 1, maxFor(i)) } : i
      );
    case 'decrease':
      // Never goes below 1; use "Remove" to take an item out.
      return items.map((i) =>
        i.productId === action.productId ? { ...i, quantity: Math.max(i.quantity - 1, 1) } : i
      );
    case 'remove':
      return items.filter((i) => i.productId !== action.productId);
    case 'clear':
      return [];
    default:
      return items;
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, [], loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable: the cart simply won't persist */
    }
  }, [items]);

  // Derived values are computed from `items`, never stored separately, so they can't drift out of sync.
  const value = useMemo(
    () => ({
      items,
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      maxFor,
      addToCart: (product) => dispatch({ type: 'add', product }),
      increase: (productId) => dispatch({ type: 'increase', productId }),
      decrease: (productId) => dispatch({ type: 'decrease', productId }),
      remove: (productId) => dispatch({ type: 'remove', productId }),
      clearCart: () => dispatch({ type: 'clear' }),
    }),
    [items]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
