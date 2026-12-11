import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { orderApi } from '../../services/api';
import { formatPrice, getErrorMessage } from '../../utils/helpers';
import './CheckoutPage.css';

const initialShipping = { fullName: '', address: '', city: '', state: '', zipCode: '', country: 'USA', phone: '' };

export default function CheckoutPage() {
  const { cart, fetchCart } = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [shipping, setShipping] = useState(initialShipping);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1); // 1=shipping, 2=review

  const shippingCost = (cart.subtotal || 0) >= 100 ? 0 : 9.99;
  const total = (cart.subtotal || 0) + shippingCost;

  const validateShipping = () => {
    const e = {};
    if (!shipping.fullName.trim()) e.fullName = 'Full name is required';
    if (!shipping.address.trim()) e.address = 'Address is required';
    if (!shipping.city.trim()) e.city = 'City is required';
    if (!shipping.state.trim()) e.state = 'State is required';
    if (!shipping.zipCode.trim()) e.zipCode = 'ZIP code is required';
    if (!shipping.country.trim()) e.country = 'Country is required';
    return e;
  };

  const handleNextStep = () => {
    const errs = validateShipping();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setStep(2);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const { data } = await orderApi.create({ shipping });
      await fetchCart();
      toast.success('Order placed successfully!');
      navigate(`/orders/${data.order._id}`, { state: { newOrder: true } });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="page-wrapper"><div className="container">
        <div className="empty-state">
          <h3>Your cart is empty</h3>
          <p>Add some products before checking out.</p>
          <Link to="/products" className="btn btn-primary" style={{ marginTop: '1rem' }}>Go Shopping</Link>
        </div>
      </div></div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="container">
        <h1 className="page-title">Checkout</h1>
        <div className="checkout-steps">
          <div className={`step ${step >= 1 ? 'active' : ''}`}>1. Shipping</div>
          <div className="step-divider">→</div>
          <div className={`step ${step >= 2 ? 'active' : ''}`}>2. Review & Pay</div>
        </div>

        <div className="checkout-layout">
          <div className="checkout-main">
            {step === 1 && (
              <div className="card" style={{ padding: '1.75rem' }}>
                <h2 className="section-title">Shipping Information</h2>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="fullName">Full Name *</label>
                    <input id="fullName" className={`form-input ${errors.fullName ? 'error' : ''}`} value={shipping.fullName}
                      onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })} autoComplete="name" />
                    {errors.fullName && <p className="form-error">{errors.fullName}</p>}
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="phone">Phone</label>
                    <input id="phone" className="form-input" value={shipping.phone}
                      onChange={(e) => setShipping({ ...shipping, phone: e.target.value })} autoComplete="tel" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="address">Street Address *</label>
                  <input id="address" className={`form-input ${errors.address ? 'error' : ''}`} value={shipping.address}
                    onChange={(e) => setShipping({ ...shipping, address: e.target.value })} autoComplete="street-address" />
                  {errors.address && <p className="form-error">{errors.address}</p>}
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="city">City *</label>
                    <input id="city" className={`form-input ${errors.city ? 'error' : ''}`} value={shipping.city}
                      onChange={(e) => setShipping({ ...shipping, city: e.target.value })} autoComplete="address-level2" />
                    {errors.city && <p className="form-error">{errors.city}</p>}
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="state">State / Province *</label>
                    <input id="state" className={`form-input ${errors.state ? 'error' : ''}`} value={shipping.state}
                      onChange={(e) => setShipping({ ...shipping, state: e.target.value })} autoComplete="address-level1" />
                    {errors.state && <p className="form-error">{errors.state}</p>}
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="zipCode">ZIP / Postal Code *</label>
                    <input id="zipCode" className={`form-input ${errors.zipCode ? 'error' : ''}`} value={shipping.zipCode}
                      onChange={(e) => setShipping({ ...shipping, zipCode: e.target.value })} autoComplete="postal-code" />
                    {errors.zipCode && <p className="form-error">{errors.zipCode}</p>}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="country">Country *</label>
                  <input id="country" className={`form-input ${errors.country ? 'error' : ''}`} value={shipping.country}
                    onChange={(e) => setShipping({ ...shipping, country: e.target.value })} autoComplete="country-name" />
                  {errors.country && <p className="form-error">{errors.country}</p>}
                </div>
                <button className="btn btn-primary btn-lg" onClick={handleNextStep}>Continue to Review →</button>
              </div>
            )}

            {step === 2 && (
              <div>
                <div className="card" style={{ padding: '1.75rem', marginBottom: '1rem' }}>
                  <div className="flex-between" style={{ marginBottom: '1rem' }}>
                    <h2 className="section-title" style={{ marginBottom: 0 }}>Shipping to</h2>
                    <button className="btn btn-ghost btn-sm" onClick={() => setStep(1)}>Edit</button>
                  </div>
                  <p>{shipping.fullName}</p>
                  <p style={{ color: 'var(--color-text-muted)' }}>{shipping.address}, {shipping.city}, {shipping.state} {shipping.zipCode}, {shipping.country}</p>
                  {shipping.phone && <p style={{ color: 'var(--color-text-muted)' }}>{shipping.phone}</p>}
                </div>

                <div className="card" style={{ padding: '1.75rem' }}>
                  <h2 className="section-title">Order Items</h2>
                  {cart.items.map(({ product, quantity, subtotal }) => (
                    <div key={product._id} className="review-item">
                      <img src={product.images?.[0] || 'https://placehold.co/48x48?text=?'} alt={product.name} className="review-item-img" onError={(e) => { e.target.src = 'https://placehold.co/48x48'; }} />
                      <span className="review-item-name">{product.name} <span style={{ color: 'var(--color-text-muted)' }}>×{quantity}</span></span>
                      <span>{formatPrice(subtotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="demo-payment-notice alert alert-info" style={{ marginTop: '1rem' }}>
                  <strong>Demo Checkout</strong> — No real payment is required. Your order will be created with a demo payment status.
                </div>

                <button className="btn btn-primary btn-lg btn-full" style={{ marginTop: '1rem' }} onClick={handleSubmit} disabled={submitting}>
                  {submitting ? <><span className="spinner spinner-sm"/> Placing Order…</> : `Confirm Order • ${formatPrice(total)}`}
                </button>
              </div>
            )}
          </div>

          <div className="checkout-sidebar">
            <div className="card" style={{ padding: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem', fontWeight: 700 }}>Order Summary</h3>
              {cart.items.map(({ product, quantity, subtotal }) => (
                <div key={product._id} className="summary-item">
                  <span>{product.name} ×{quantity}</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
              ))}
              <div className="summary-row" style={{ paddingTop: '.75rem', borderTop: '1px solid var(--color-border)', marginTop: '.5rem' }}>
                <span>Subtotal</span><span>{formatPrice(cart.subtotal)}</span>
              </div>
              <div className="summary-row">
                <span>Shipping</span><span>{shippingCost === 0 ? 'Free' : formatPrice(shippingCost)}</span>
              </div>
              <div className="summary-row summary-total">
                <strong>Total</strong><strong>{formatPrice(total)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
