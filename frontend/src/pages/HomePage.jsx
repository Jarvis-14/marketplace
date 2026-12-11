import { useEffect, useState } from 'react';
import ProductCard from '../components/ProductCard';
import StatusMessage from '../components/StatusMessage';
import { getProducts } from '../services/api';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    // `cancelled` stops us updating state if the user leaves the page before the response arrives.
    let cancelled = false;
    getProducts()
      .then((data) => { if (!cancelled) { setProducts(data); setStatus('ready'); } })
      .catch((err) => { if (!cancelled) { setErrorMessage(err.message); setStatus('error'); } });
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Four devices, picked to last.</h1>
          <p className="hero__intro">
            Headphones, a watch, a mouse and a speaker. Add what you need and check out in under a minute.
          </p>
        </div>
      </section>

      <section className="container" aria-labelledby="products-heading">
        <h2 id="products-heading" className="visually-hidden">Products</h2>
        {status === 'loading' && <StatusMessage title="Loading products…" />}
        {status === 'error' && (
          <StatusMessage kind="error" title="Products could not be loaded">{errorMessage}</StatusMessage>
        )}
        {status === 'ready' && (
          <div className="grid">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>
    </>
  );
}
