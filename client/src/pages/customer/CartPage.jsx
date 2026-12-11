import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../utils/helpers';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import './CartPage.css';

const FALLBACK = 'https://placehold.co/80x80?text=No+Image';

export default function CartPage() {
  const { cart, loading, updateItem, removeItem } = useCart();
  const toast = useToast();

  const handleUpdateQty = async (productId, newQty, stock) => {
    if (newQty < 1 || newQty > stock) return;
    try { await updateItem(productId, newQty); }
    catch (err) { toast.error(err?.response?.data?.message || 'Could not update quantity.'); }
  };

  const handleRemove = async (productId, name) => {
    try { await removeItem(productId); toast.info(`"${name}" removed from cart.`); }
    catch { toast.error('Could not remove item.'); }
  };

  const shippingCost = cart.subtotal >= 100 ? 0 : 9.99;
  const total = (cart.subtotal || 0) + shippingCost;

  if (loading) return <LoadingSpinner text="Loading cart…" />;

  return (
    <div className="page-wrapper">
      <div className="container">
        <h1 className="page-title">Shopping Cart</h1>

        {cart.items.length === 0 ? (
          <div className="empty-state">
            <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
            </svg>
            <h3>Your cart is empty</h3>
            <p>Add some products to get started.</p>
            <Link to="/products" className="btn btn-primary" style={{ marginTop: '1rem' }}>Continue Shopping</Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items">
              {cart.items.map(({ product, quantity, subtotal }) => (
                <div key={product._id} className="cart-item card">
                  <img
                    src={product.images?.[0] || FALLBACK}
                    alt={product.name}
                    className="cart-item-img"
                    onError={(e) => { e.target.src = FALLBACK; }}
                  />
                  <div className="cart-item-info">
                    <Link to={`/products/${product._id}`} className="cart-item-name">{product.name}</Link>
                    <span className="cart-item-category">{product.category}</span>
                    <span className="cart-item-price">{formatPrice(product.price)} each</span>
                    {product.stock < 10 && product.stock > 0 && (
                      <span style={{ fontSize: '.8rem', color: 'var(--color-warning)' }}>Only {product.stock} left</span>
                    )}
                  </div>
                  <div className="cart-item-qty">
                    <button className="qty-btn" onClick={() => handleUpdateQty(product._id, quantity - 1, product.stock)} disabled={quantity <= 1} aria-label="Decrease">−</button>
                    <span className="qty-display">{quantity}</span>
                    <button className="qty-btn" onClick={() => handleUpdateQty(product._id, quantity + 1, product.stock)} disabled={quantity >= product.stock} aria-label="Increase">+</button>
                  </div>
                  <div className="cart-item-subtotal">
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <button className="remove-btn" onClick={() => handleRemove(product._id, product.name)} aria-label={`Remove ${product.name}`}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                  </button>
                </div>
              ))}
              <div className="cart-actions-row">
                <Link to="/products" className="btn btn-secondary">← Continue Shopping</Link>
              </div>
            </div>

            <div className="cart-summary card">
              <h2 className="cart-summary-title">Order Summary</h2>
              <div className="summary-row">
                <span>Subtotal ({cart.items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                <span>{formatPrice(cart.subtotal)}</span>
              </div>
              <div className="summary-row">
                <span>Shipping</span>
                <span>{shippingCost === 0 ? <span className="badge badge-success">Free</span> : formatPrice(shippingCost)}</span>
              </div>
              {shippingCost > 0 && (
                <p className="free-shipping-note">Add {formatPrice(100 - cart.subtotal)} more for free shipping!</p>
              )}
              <div className="summary-row summary-total">
                <strong>Total</strong>
                <strong>{formatPrice(total)}</strong>
              </div>
              <Link to="/checkout" className="btn btn-primary btn-full btn-lg" style={{ marginTop: '1rem' }}>
                Proceed to Checkout
              </Link>
              <p className="secure-note">🔒 Secure checkout</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
