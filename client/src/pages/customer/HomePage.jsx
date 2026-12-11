import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { productApi } from '../../services/api';
import ProductCard from '../../components/products/ProductCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import './HomePage.css';

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [recent, setRecent] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [searchQ, setSearchQ] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [featRes, recentRes, catRes] = await Promise.all([
          productApi.list({ featured: 'true', limit: 4 }),
          productApi.list({ sort: 'createdAt', order: 'desc', limit: 8 }),
          productApi.categories(),
        ]);
        setFeatured(featRes.data.products);
        setRecent(recentRes.data.products);
        setCategories(catRes.data.categories);
      } catch (err) {
        setError('Failed to load products. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQ.trim()) navigate(`/products?search=${encodeURIComponent(searchQ.trim())}`);
  };

  if (loading) return <LoadingSpinner text="Loading store…" />;

  return (
    <div className="home">
      {/* Hero */}
      <section className="hero">
        <div className="hero-content">
          <h1>Discover Products You'll <span>Love</span></h1>
          <p>Shop thousands of quality products with fast shipping and easy returns.</p>
          <form className="hero-search" onSubmit={handleSearch}>
            <input
              className="form-input"
              type="search"
              placeholder="What are you looking for?"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              aria-label="Search products"
            />
            <button type="submit" className="btn btn-primary btn-lg">Search</button>
          </form>
          <div className="hero-badges">
            <span>✓ Free shipping over $100</span>
            <span>✓ 30-day returns</span>
            <span>✓ Secure checkout</span>
          </div>
        </div>
        <div className="hero-img" aria-hidden="true">
          <div className="hero-img-blob">🛍️</div>
        </div>
      </section>

      {error && <div className="container"><ErrorMessage message={error} /></div>}

      {/* Categories */}
      {categories.length > 0 && (
        <section className="home-section">
          <div className="container">
            <h2 className="section-title">Shop by Category</h2>
            <div className="categories-grid">
              {categories.map((cat) => (
                <Link key={cat} to={`/products?category=${encodeURIComponent(cat)}`} className="category-chip">
                  {cat}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured */}
      {featured.length > 0 && (
        <section className="home-section home-section-alt">
          <div className="container">
            <div className="flex-between" style={{ marginBottom: '1.25rem' }}>
              <h2 className="section-title" style={{ marginBottom: 0 }}>Featured Products</h2>
              <Link to="/products?featured=true" className="btn btn-secondary btn-sm">View All</Link>
            </div>
            <div className="grid-products">
              {featured.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* Recent */}
      {recent.length > 0 && (
        <section className="home-section">
          <div className="container">
            <div className="flex-between" style={{ marginBottom: '1.25rem' }}>
              <h2 className="section-title" style={{ marginBottom: 0 }}>New Arrivals</h2>
              <Link to="/products" className="btn btn-secondary btn-sm">View All</Link>
            </div>
            <div className="grid-products">
              {recent.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* CTA banner */}
      <section className="cta-banner">
        <div className="container">
          <h2>Free Shipping on Orders Over $100</h2>
          <p>Get your favourite products delivered right to your door.</p>
          <Link to="/products" className="btn btn-primary btn-lg">Start Shopping</Link>
        </div>
      </section>
    </div>
  );
}
