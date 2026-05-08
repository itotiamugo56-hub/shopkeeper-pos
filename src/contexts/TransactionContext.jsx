import React, { createContext, useContext, useState, useCallback } from 'react';

const TransactionContext = createContext(null);

export function TransactionProvider({ children }) {
  const [items, setItems] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState('fixed'); // 'fixed' or 'percentage'

  const addItem = useCallback((product) => {
    setItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                total: (item.quantity + 1) * item.selling_price - item.discount_amount
              }
            : item
        );
      }
      return [...prev, {
        id: product.id,
        code: product.code,
        name: product.name,
        selling_price: product.selling_price,
        quantity: 1,
        discount_amount: 0,
        total: product.selling_price
      }];
    });
  }, []);

  const updateQuantity = useCallback((id, delta) => {
    setItems(prev => {
      const item = prev.find(i => i.id === id);
      if (!item) return prev;
      
      const newQuantity = item.quantity + delta;
      if (newQuantity <= 0) {
        return prev.filter(i => i.id !== id);
      }
      
      return prev.map(i =>
        i.id === id
          ? {
              ...i,
              quantity: newQuantity,
              total: (newQuantity * i.selling_price) - i.discount_amount
            }
          : i
      );
    });
  }, []);

  const removeItem = useCallback((id) => {
    setItems(prev => prev.filter(i => i.id !== id));
  }, []);

  const applyItemDiscount = useCallback((id, discountAmount) => {
    setItems(prev => prev.map(item =>
      item.id === id
        ? {
            ...item,
            discount_amount: discountAmount,
            total: (item.quantity * item.selling_price) - discountAmount
          }
        : item
    ));
  }, []);

  const clearTransaction = useCallback(() => {
    setItems([]);
    setDiscount(0);
    setDiscountType('fixed');
  }, []);

  const voidLastItem = useCallback(() => {
    setItems(prev => prev.slice(0, -1));
  }, []);

  const getSubtotal = useCallback(() => {
    return items.reduce((sum, item) => sum + (item.quantity * item.selling_price), 0);
  }, [items]);

  const getItemDiscountsTotal = useCallback(() => {
    return items.reduce((sum, item) => sum + (item.discount_amount || 0), 0);
  }, [items]);

  const getGlobalDiscountAmount = useCallback(() => {
    const subtotal = getSubtotal() - getItemDiscountsTotal();
    if (discountType === 'percentage') {
      return subtotal * (discount / 100);
    }
    return discount;
  }, [discount, discountType, getSubtotal, getItemDiscountsTotal]);

  const getTaxableAmount = useCallback(() => {
    const subtotal = getSubtotal();
    const itemDiscounts = getItemDiscountsTotal();
    const globalDiscount = getGlobalDiscountAmount();
    return subtotal - itemDiscounts - globalDiscount;
  }, [getSubtotal, getItemDiscountsTotal, getGlobalDiscountAmount]);

  const getTaxAmount = useCallback((taxRate = 0.16) => {
    return getTaxableAmount() * taxRate;
  }, [getTaxableAmount]);

  const getTotal = useCallback((taxRate = 0.16) => {
    return getTaxableAmount() + getTaxAmount(taxRate);
  }, [getTaxableAmount, getTaxAmount]);

  const value = {
    items,
    discount,
    discountType,
    setDiscount,
    setDiscountType,
    addItem,
    updateQuantity,
    removeItem,
    applyItemDiscount,
    clearTransaction,
    voidLastItem,
    getSubtotal,
    getItemDiscountsTotal,
    getGlobalDiscountAmount,
    getTaxableAmount,
    getTaxAmount,
    getTotal
  };

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransaction() {
  const context = useContext(TransactionContext);
  if (!context) {
    throw new Error('useTransaction must be used within TransactionProvider');
  }
  return context;
}