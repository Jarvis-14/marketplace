import { Link, NavLink } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { itemCount } = useCart();

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Link to="/" className="logo" aria-label="Marketplace home">
          {/* Simple inline mark: a shopping bag. Inline SVG = no extra file to load. */}
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
            <rect x="3" y="8" width="22" height="17" rx="4" fill="currentColor" />
            <path d="M9 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <circle cx="10.5" cy="15.5" r="1.8" fill="#F2F4F7" />
            <circle cx="17.5" cy="15.5" r="1.8" fill="#F2F4F7" />
          </svg>
          <span>Marketplace</span>
        </Link>

        <nav className="navbar__links" aria-label="Main">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/cart" className="cart-link" aria-label={`Cart, ${itemCount} items`}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" />
              <path d="M2 3h3l2.6 12.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L21 7H6" />
            </svg>
            <span>Cart</span>
            {/* Only show the badge when there is something in the cart. */}
            {itemCount > 0 && <span className="badge" data-testid="cart-count">{itemCount}</span>}
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
