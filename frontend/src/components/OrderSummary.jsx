import { formatPrice } from '../utils/format';

// Shared by the Cart, Checkout and Confirmation pages. `lines` need: name, quantity, and
// either unitPrice (order from API) or price (cart item), so one component serves all three.
export default function OrderSummary({ lines, total, children }) {
  return (
    <aside className="summary" aria-label="Order summary">
      <h2>Order summary</h2>
      <ul className="summary__lines">
        {lines.map((line) => {
          const unit = line.unitPrice ?? line.price;
          return (
            <li key={line.productId}>
              <span>{line.name} × {line.quantity}</span>
              <span>{formatPrice(unit * line.quantity)}</span>
            </li>
          );
        })}
      </ul>
      <dl className="summary__totals">
        <div><dt>Subtotal</dt><dd>{formatPrice(total)}</dd></div>
        <div><dt>Delivery</dt><dd>Free</dd></div>
        <div className="summary__grand"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
      </dl>
      {children}
    </aside>
  );
}
