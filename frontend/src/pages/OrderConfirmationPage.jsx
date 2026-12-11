import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import OrderSummary from '../components/OrderSummary';
import StatusMessage from '../components/StatusMessage';
import { getOrder } from '../services/api';
import { formatOrderId } from '../utils/format';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  // WHY fetch by id instead of passing the order through navigation state: the page still
  // works after a refresh or when the link is opened later, and it shows what was SAVED.
  useEffect(() => {
    let cancelled = false;
    getOrder(id)
      .then((data) => { if (!cancelled) setOrder(data); })
      .catch((err) => { if (!cancelled) setError(err); });
    return () => { cancelled = true; };
  }, [id]);

  if (error) {
    return (
      <div className="container page">
        <StatusMessage kind="error" title={error.status === 404 ? 'Order not found' : 'Order could not be loaded'}
          action={<Link className="btn btn--primary" to="/">Back to products</Link>}>
          {error.message}
        </StatusMessage>
      </div>
    );
  }
  if (!order) return <div className="container page"><StatusMessage title="Loading your order…" /></div>;

  return (
    <div className="container page">
      <div className="confirmation">
        <h1>Order placed</h1>
        <p className="confirmation__id">Order ID <strong>{formatOrderId(order.id)}</strong></p>
        <p>Thank you, {order.customerName}. We will deliver to:</p>
        <p className="confirmation__address">{order.deliveryAddress}</p>
        <OrderSummary lines={order.items} total={order.totalAmount}>
          <Link className="btn btn--primary btn--block" to="/">Continue shopping</Link>
        </OrderSummary>
      </div>
    </div>
  );
}
