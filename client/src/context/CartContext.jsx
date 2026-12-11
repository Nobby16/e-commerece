import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartApi } from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotal: 0 });
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!user) { setCart({ items: [], subtotal: 0 }); return; }
    setLoading(true);
    try {
      const { data } = await cartApi.get();
      setCart(data.cart);
    } catch {
      setCart({ items: [], subtotal: 0 });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchCart(); }, [fetchCart]);

  const addItem = async (productId, quantity = 1) => {
    const { data } = await cartApi.addItem(productId, quantity);
    setCart(data.cart);
    return data;
  };

  const updateItem = async (productId, quantity) => {
    const { data } = await cartApi.updateItem(productId, quantity);
    setCart(data.cart);
  };

  const removeItem = async (productId) => {
    const { data } = await cartApi.removeItem(productId);
    setCart(data.cart);
  };

  const clearCart = async () => {
    const { data } = await cartApi.clear();
    setCart(data.cart);
  };

  const itemCount = cart.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, loading, fetchCart, addItem, updateItem, removeItem, clearCart, itemCount }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be inside CartProvider');
  return ctx;
};
