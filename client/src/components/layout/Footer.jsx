import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Link to="/" className="footer-logo">🌊 ShopWave</Link>
          <p>Your trusted online store for quality products at great prices.</p>
        </div>
        <div className="footer-links">
          <div>
            <h4>Shop</h4>
            <Link to="/products">All Products</Link>
            <Link to="/products?category=Electronics">Electronics</Link>
            <Link to="/products?category=Accessories">Accessories</Link>
          </div>
          <div>
            <h4>Account</h4>
            <Link to="/account">My Account</Link>
            <Link to="/account/orders">Order History</Link>
            <Link to="/login">Sign In</Link>
          </div>
          <div>
            <h4>Help</h4>
            <span>Free shipping over $100</span>
            <span>30-day returns</span>
            <span>24/7 support</span>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <p>© {year} ShopWave. All rights reserved. &nbsp;|&nbsp; Demo e-commerce application.</p>
      </div>
    </footer>
  );
}
