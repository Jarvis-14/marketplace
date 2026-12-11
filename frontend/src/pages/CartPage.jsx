import { Link, useNavigate } from 'react-router-dom';
import CartItemRow from '../components/CartItemRow';
import OrderSummary from '../components/OrderSummary';
import StatusMessage from '../components/StatusMessage';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { items, subtotal } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="container page">
        <StatusMessage title="Your cart is empty" action={<Link className="btn btn--primary" to="/">Browse products</Link>}>
          Add a product to start your order.
        </StatusMessage>
      </div>
    );
  }

  return (
    <div className="container page">
      <h1>Your cart</h1>
      <div className="two-col">
        <ul className="cart-list">
          {items.map((item) => <CartItemRow key={item.productId} item={item} />)}
        </ul>
        <OrderSummary lines={items} total={subtotal}>
          <button className="btn btn--primary btn--block" onClick={() => navigate('/checkout')}>
            Proceed to checkout
          </button>
        </OrderSummary>
      </div>
    </div>
  );
}
