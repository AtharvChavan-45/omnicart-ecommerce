import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cartHistory, setCartHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('omnicart_cart_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const fetchCart = async () => {
    if (!isAuthenticated || user?.role !== 'customer') {
      setCart(null);
      return;
    }
    try {
      setLoading(true);
      const res = await api.get('/cart');
      if (res.data?.success) {
        const cartData = res.data.data;
        setCart(cartData);

        // Record items into persistent cart history
        if (cartData?.items && cartData.items.length > 0) {
          setCartHistory((prev) => {
            const map = new Map(prev.map((i) => [i.product_id, i]));
            for (const item of cartData.items) {
              map.set(item.product_id, {
                product_id: item.product_id,
                product_name: item.product_name,
                price: item.price,
                image_url: item.image_url,
                sku: item.sku,
                added_at: new Date().toISOString()
              });
            }
            const updated = Array.from(map.values()).slice(0, 30);
            try {
              localStorage.setItem('omnicart_cart_history', JSON.stringify(updated));
            } catch (e) {
              console.error(e);
            }
            return updated;
          });
        }
      }
    } catch (err) {
      console.error('Failed to fetch cart:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, [isAuthenticated, user?.id, user?.role]);

  const addToCart = async (productId, quantity = 1) => {
    try {
      const res = await api.post('/cart/items', { product_id: productId, quantity });
      if (res.data?.success) {
        const cartData = res.data.data;
        setCart(cartData);
        if (cartData?.items && cartData.items.length > 0) {
          setCartHistory((prev) => {
            const map = new Map(prev.map((i) => [i.product_id, i]));
            for (const item of cartData.items) {
              map.set(item.product_id, {
                product_id: item.product_id,
                product_name: item.product_name,
                price: item.price,
                image_url: item.image_url,
                sku: item.sku,
                added_at: new Date().toISOString()
              });
            }
            const updated = Array.from(map.values()).slice(0, 30);
            try {
              localStorage.setItem('omnicart_cart_history', JSON.stringify(updated));
            } catch (e) {
              console.error(e);
            }
            return updated;
          });
        }
        return { success: true, message: 'Added to cart' };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to add item to cart';
      return { success: false, message: msg };
    }
  };

  const updateQuantity = async (cartItemId, quantity) => {
    try {
      const res = await api.put(`/cart/items/${cartItemId}`, { quantity });
      if (res.data?.success) {
        setCart(res.data.data);
        return { success: true };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update quantity';
      return { success: false, message: msg };
    }
  };

  const removeItem = async (cartItemId) => {
    try {
      const res = await api.delete(`/cart/items/${cartItemId}`);
      if (res.data?.success) {
        setCart(res.data.data);
        return { success: true };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to remove item';
      return { success: false, message: msg };
    }
  };

  const clearCart = async () => {
    try {
      const res = await api.delete('/cart');
      if (res.data?.success) {
        setCart(res.data.data);
        return { success: true };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to clear cart';
      return { success: false, message: msg };
    }
  };

  const clearCartHistory = () => {
    setCartHistory([]);
    try {
      localStorage.removeItem('omnicart_cart_history');
    } catch (e) {
      console.error(e);
    }
  };

  const totalItems = cart?.total_items || 0;
  const subtotal = cart?.subtotal || 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        cartHistory,
        clearCartHistory,
        totalItems,
        subtotal,
        loading,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart: fetchCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
