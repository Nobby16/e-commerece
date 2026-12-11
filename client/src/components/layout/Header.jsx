import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import './Header.css';

export default function Header() {
  const { user, logout, isAdmin } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQ.trim()) navigate(`/products?search=${encodeURIComponent(searchQ.trim())}`);
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="header">
      <div className="container header-inner">
        {/* Logo */}
        <Link to="/" className="logo" aria-label="ShopWave home">
          <span className="logo-icon">🌊</span>
          <span className="logo-text">ShopWave</span>
        </Link>

        {/* Search */}
        <form className="search-form" onSubmit={handleSearch} role="search">
          <input
            className="search-input"
            type="search"
            placeholder="Search products…"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            aria-label="Search products"
          />
          <button type="submit" className="search-btn" aria-label="Search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </button>
        </form>

        {/* Nav */}
        <nav className="header-nav" aria-label="Main navigation">
          <Link to="/products" className={`nav-link ${location.pathname === '/products' ? 'active' : ''}`}>
            Shop
          </Link>

          <Link to="/cart" className="nav-cart" aria-label={`Cart (${itemCount} items)`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 01-8 0"/>
            </svg>
            {itemCount > 0 && <span className="cart-badge">{itemCount > 99 ? '99+' : itemCount}</span>}
          </Link>

          {user ? (
            <div className="user-menu">
              <button className="user-btn" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-haspopup="true">
                <span className="user-avatar">{user.name.charAt(0).toUpperCase()}</span>
                <span className="hide-mobile">{user.name.split(' ')[0]}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              {menuOpen && (
                <div className="dropdown" role="menu">
                  <Link to="/account" className="dropdown-item" onClick={() => setMenuOpen(false)} role="menuitem">My Account</Link>
                  <Link to="/account/orders" className="dropdown-item" onClick={() => setMenuOpen(false)} role="menuitem">Orders</Link>
                  {isAdmin && <Link to="/admin" className="dropdown-item dropdown-admin" onClick={() => setMenuOpen(false)} role="menuitem">Admin Dashboard</Link>}
                  <hr className="dropdown-divider"/>
                  <button className="dropdown-item dropdown-logout" onClick={handleLogout} role="menuitem">Sign Out</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">Sign In</Link>
          )}
        </nav>

        {/* Mobile hamburger */}
        <button className="mobile-menu-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu" aria-expanded={menuOpen}>
          <span></span><span></span><span></span>
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="mobile-menu">
          <form className="search-form mobile-search" onSubmit={handleSearch}>
            <input className="search-input" type="search" placeholder="Search…" value={searchQ} onChange={(e) => setSearchQ(e.target.value)} aria-label="Search"/>
            <button type="submit" className="search-btn"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></button>
          </form>
          <Link to="/products" className="mobile-link" onClick={() => setMenuOpen(false)}>Shop</Link>
          <Link to="/cart" className="mobile-link" onClick={() => setMenuOpen(false)}>Cart {itemCount > 0 && `(${itemCount})`}</Link>
          {user ? (
            <>
              <Link to="/account" className="mobile-link" onClick={() => setMenuOpen(false)}>My Account</Link>
              <Link to="/account/orders" className="mobile-link" onClick={() => setMenuOpen(false)}>Orders</Link>
              {isAdmin && <Link to="/admin" className="mobile-link" onClick={() => setMenuOpen(false)}>Admin Dashboard</Link>}
              <button className="mobile-link mobile-logout" onClick={handleLogout}>Sign Out</button>
            </>
          ) : (
            <Link to="/login" className="mobile-link" onClick={() => setMenuOpen(false)}>Sign In</Link>
          )}
        </div>
      )}
    </header>
  );
}
