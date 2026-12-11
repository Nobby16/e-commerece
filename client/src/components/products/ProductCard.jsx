import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice, truncate } from '../../utils/helpers';
import './ProductCard.css';

const FALLBACK = 'https://placehold.co/400x300?text=No+Image';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [imgSrc, setImgSrc] = useState(product.images?.[0] || FALLBACK);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    if (!user) { toast.info('Please sign in to add items to your cart.'); return; }
    if (product.stock === 0) return;
    setAdding(true);
    try {
      await addItem(product._id, 1);
      toast.success(`"${product.name}" added to cart!`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not add to cart.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="product-card card">
      <Link to={`/products/${product._id}`} className="product-card-img-wrap">
        <img
          src={imgSrc}
          alt={product.name}
          className="product-card-img"
          onError={() => setImgSrc(FALLBACK)}
          loading="lazy"
        />
        {product.stock === 0 && <span className="out-of-stock-overlay">Out of Stock</span>}
        {product.featured && <span className="featured-badge">Featured</span>}
      </Link>
      <div className="product-card-body">
        <span className="product-category">{product.category}</span>
        <Link to={`/products/${product._id}`}>
          <h3 className="product-name">{truncate(product.name, 60)}</h3>
        </Link>
        <div className="product-card-footer">
          <span className="price price-lg">{formatPrice(product.price)}</span>
          <button
            className="btn btn-primary btn-sm"
            onClick={handleAddToCart}
            disabled={adding || product.stock === 0}
            aria-label={`Add ${product.name} to cart`}
          >
            {adding ? <span className="spinner spinner-sm"/> : product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
        {product.stock > 0 && product.stock <= 5 && (
          <p className="low-stock">Only {product.stock} left!</p>
        )}
      </div>
    </article>
  );
}
