import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import StatusMessage from './components/StatusMessage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import HomePage from './pages/HomePage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-confirmation/:id" element={<OrderConfirmationPage />} />
          <Route path="*" element={<div className="container page"><StatusMessage title="Page not found">Check the address or go back to the home page.</StatusMessage></div>} />
        </Routes>
      </main>
      <footer className="footer"><div className="container">Marketplace · a practice store for learning DevOps</div></footer>
    </>
  );
}
