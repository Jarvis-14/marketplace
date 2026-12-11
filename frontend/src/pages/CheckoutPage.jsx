import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import OrderSummary from '../components/OrderSummary';
import { useCart } from '../context/CartContext';
import { createOrder } from '../services/api';

// Same rules as backend/src/middleware/validateOrder.js. The browser check gives instant
// feedback; the server check is the one that actually protects the data.
function validate(values) {
  const errors = {};
  if (values.customerName.trim().length < 2) errors.customerName = 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Enter a valid email address.';
  if (!/^(\+91[\s-]?)?[6-9]\d{9}$/.test(values.phone.trim())) errors.phone = 'Enter a 10-digit Indian mobile number.';
  if (values.deliveryAddress.trim().length < 10) errors.deliveryAddress = 'Enter your full delivery address (at least 10 characters).';
  return errors;
}

const FIELDS = [
  { name: 'customerName', label: 'Full name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email address', type: 'email', autoComplete: 'email' },
  { name: 'phone', label: 'Phone number', type: 'tel', autoComplete: 'tel' },
];

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();
  const [values, setValues] = useState({ customerName: '', email: '', phone: '', deliveryAddress: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Nothing to check out? Send the customer back to the cart instead of showing an empty form.
  if (items.length === 0) return <Navigate to="/cart" replace />;

  const handleChange = (e) => setValues({ ...values, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser's default full-page form submit
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      // We send only product ids and quantities. Prices are looked up by the server.
      const order = await createOrder({
        ...values,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      clearCart();
      navigate(`/order-confirmation/${order.id}`, { replace: true });
    } catch (err) {
      setSubmitError(err); // e.g. 409 "out of stock", with details listing which items
      setSubmitting(false);
    }
  }

  return (
    <div className="container page">
      <h1>Checkout</h1>
      <div className="two-col">
        <form className="form" onSubmit={handleSubmit} noValidate>
          {FIELDS.map((f) => (
            <div className="field" key={f.name}>
              <label htmlFor={f.name}>{f.label}</label>
              <input id={f.name} name={f.name} type={f.type} autoComplete={f.autoComplete}
                value={values[f.name]} onChange={handleChange}
                aria-invalid={Boolean(errors[f.name])} aria-describedby={errors[f.name] ? `${f.name}-error` : undefined} />
              {errors[f.name] && <p className="field__error" id={`${f.name}-error`}>{errors[f.name]}</p>}
            </div>
          ))}
          <div className="field">
            <label htmlFor="deliveryAddress">Delivery address</label>
            <textarea id="deliveryAddress" name="deliveryAddress" rows="4" autoComplete="street-address"
              value={values.deliveryAddress} onChange={handleChange}
              aria-invalid={Boolean(errors.deliveryAddress)} aria-describedby={errors.deliveryAddress ? 'deliveryAddress-error' : undefined} />
            {errors.deliveryAddress && <p className="field__error" id="deliveryAddress-error">{errors.deliveryAddress}</p>}
          </div>

          {submitError && (
            <div className="status status--error" role="alert">
              <h2>{submitError.message}</h2>
              {submitError.details.length > 0 && (
                <ul>{submitError.details.map((d) => <li key={d}>{d}</li>)}</ul>
              )}
              {submitError.status === 409 && <p>Update your cart quantities, then try again.</p>}
            </div>
          )}

          <button className="btn btn--primary btn--block" type="submit" disabled={submitting}>
            {submitting ? 'Placing order…' : 'Place order'}
          </button>
          <p className="muted">No payment is taken. This is a practice store.</p>
        </form>

        <OrderSummary lines={items} total={subtotal} />
      </div>
    </div>
  );
}
