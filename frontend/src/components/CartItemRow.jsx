import { useCart } from '../context/CartContext';
import { formatPrice } from '../utils/format';

export default function CartItemRow({ item }) {
  const { increase, decrease, remove, maxFor } = useCart();
  const atMax = item.quantity >= maxFor(item);

  return (
    <li className="cart-row">
      <img src={item.imageUrl} alt="" width="96" height="72" />
      <div className="cart-row__info">
        <h3>{item.name}</h3>
        <p className="muted">{formatPrice(item.price)} each</p>
        <button className="link-button" onClick={() => remove(item.productId)}>
          Remove {item.name}
        </button>
      </div>

      <div className="qty" role="group" aria-label={`Quantity of ${item.name}`}>
        <button onClick={() => decrease(item.productId)} disabled={item.quantity <= 1} aria-label="Decrease quantity">−</button>
        <span aria-live="polite">{item.quantity}</span>
        <button onClick={() => increase(item.productId)} disabled={atMax} aria-label="Increase quantity" title={atMax ? 'Maximum available quantity' : undefined}>+</button>
      </div>

      <strong className="cart-row__total">{formatPrice(item.price * item.quantity)}</strong>
    </li>
  );
}
