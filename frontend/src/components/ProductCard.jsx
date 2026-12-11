import { useEffect, useState } from 'react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../utils/format';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const soldOut = product.stockQuantity === 0;

  // Brief "Added" confirmation after the click. The timer is cleaned up so it can't
  // update state after the card has been removed from the page.
  useEffect(() => {
    if (!justAdded) return undefined;
    const timer = setTimeout(() => setJustAdded(false), 1200);
    return () => clearTimeout(timer);
  }, [justAdded]);

  function handleAdd() {
    addToCart(product);
    setJustAdded(true);
  }

  return (
    <article className="card">
      {/* The image's own width/height reserve space, so the page doesn't jump as images load. */}
      <img className="card__image" src={product.imageUrl} alt={product.name} width="400" height="300" loading="lazy" />
      <div className="card__body">
        <h3>{product.name}</h3>
        <p className="card__desc">{product.description}</p>
        <div className="card__footer">
          <span className="price">{formatPrice(product.price)}</span>
          <button className="btn btn--primary" onClick={handleAdd} disabled={soldOut}>
            {soldOut ? 'Out of stock' : justAdded ? 'Added to cart' : 'Add to cart'}
          </button>
        </div>
        {!soldOut && product.stockQuantity <= 10 && (
          <p className="card__stock">Only {product.stockQuantity} left</p>
        )}
      </div>
    </article>
  );
}
