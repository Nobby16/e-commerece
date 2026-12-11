import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { productApi } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../utils/helpers';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import './ProductDetailPage.css';

const FALLBACK = 'https://placehold.co/600x450?text=No+Image';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { user } = useAuth();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    setLoading(true);
    productApi.get(id)
      .then(({ data }) => { setProduct(data.product); setLoading(false); })
      .catch(() => { setError('Product not found.'); setLoading(false); });
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) { toast.info('Please sign in to add items to your cart.'); navigate('/login'); return; }
    setAdding(true);
    try {
      await addItem(product._id, quantity);
      toast.success(`${quantity}× "${product.name}" added to cart!`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not add to cart.');
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading product…" />;
  if (error) return <div className="container page-wrapper"><ErrorMessage message={error} /><Link to="/products" className="btn btn-secondary" style={{ marginTop: '1rem' }}>← Back to Shop</Link></div>;

  const images = product.images?.length ? product.images : [FALLBACK];
  const inStock = product.stock > 0;

  return (
    <div className="page-wrapper">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link> <span>/</span>
          <Link to="/products">Shop</Link> <span>/</span>
          <Link to={`/products?category=${product.category}`}>{product.category}</Link> <span>/</span>
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className="product-detail-grid">
          {/* Images */}
          <div className="product-images">
            <img
              src={images[activeImg] || FALLBACK}
              alt={product.name}
              className="product-main-img"
              onError={(e) => { e.target.src = FALLBACK; }}
            />
            {images.length > 1 && (
              <div className="product-thumbs">
                {images.map((img, i) => (
                  <button key={i} className={`thumb-btn ${i === activeImg ? 'active' : ''}`} onClick={() => setActiveImg(i)} aria-label={`Image ${i + 1}`}>
                    <img src={img} alt="" onError={(e) => { e.target.src = FALLBACK; }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="product-info">
            <span className="product-category">{product.category}</span>
            <h1 className="product-detail-name">{product.name}</h1>
            <p className="product-detail-price">{formatPrice(product.price)}</p>

            <div className="stock-status">
              {inStock ? (
                <span className="badge badge-success">In Stock ({product.stock} available)</span>
              ) : (
                <span className="badge badge-danger">Out of Stock</span>
              )}
            </div>

            {product.description && (
              <p className="product-description">{product.description}</p>
            )}

            {product.sku && <p className="product-sku">SKU: {product.sku}</p>}

            {inStock && (
              <div className="quantity-row">
                <label className="form-label" htmlFor="qty">Quantity</label>
                <div className="qty-controls">
                  <button className="qty-btn" onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity" disabled={quantity <= 1}>−</button>
                  <input
                    id="qty" type="number" className="qty-input" value={quantity} min="1" max={product.stock}
                    onChange={(e) => setQuantity(Math.min(product.stock, Math.max(1, parseInt(e.target.value) || 1)))}
                    aria-label="Quantity"
                  />
                  <button className="qty-btn" onClick={() => setQuantity(Math.min(product.stock, quantity + 1))} aria-label="Increase quantity" disabled={quantity >= product.stock}>+</button>
                </div>
              </div>
            )}

            <div className="product-actions">
              <button
                className="btn btn-primary btn-lg btn-full"
                onClick={handleAddToCart}
                disabled={!inStock || adding}
                aria-disabled={!inStock}
              >
                {adding ? <><span className="spinner spinner-sm"/> Adding…</> : !inStock ? 'Out of Stock' : 'Add to Cart'}
              </button>
              <Link to="/cart" className="btn btn-secondary btn-lg btn-full">View Cart</Link>
            </div>

            <div className="product-perks">
              <span>🚚 Free shipping on orders over $100</span>
              <span>↩️ 30-day returns</span>
              <span>🔒 Secure checkout</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
