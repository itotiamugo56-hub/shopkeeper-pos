import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { TransactionProvider, useTransaction } from '../../contexts/TransactionContext';
import ProductSearch from './ProductSearch';
import ActiveTransaction from './ActiveTransaction';
import PaymentSection from './PaymentSection';
import { buildProductIndex, refreshProductCache } from '../../utils/productSearch';

// Inner component that uses transaction context
function POSContent() {
  const { user } = useAuth();
  const { 
    items, 
    addItem,
    clearTransaction, 
    getSubtotal, 
    getItemDiscountsTotal, 
    getGlobalDiscountAmount, 
    getTaxAmount, 
    getTotal 
  } = useTransaction();
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);

  // Initialize product search index
  useEffect(() => {
    buildProductIndex();
    // Refresh every 30 seconds (in case products change elsewhere)
    const interval = setInterval(refreshProductCache, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleAddProduct = (product) => {
    // Check stock before adding
    if (product.stock <= 0) {
      alert(`⚠️ ${product.name} is out of stock!`);
      return;
    }
    
    addItem(product);
  };

  const handleCompleteSale = async (payments, amountReceived) => {
    if (items.length === 0) {
      alert('No items in transaction');
      return;
    }

    setIsProcessing(true);

    try {
      const subtotal = getSubtotal();
      const itemDiscounts = getItemDiscountsTotal();
      const globalDiscount = getGlobalDiscountAmount();
      const taxAmount = getTaxAmount(0.16);
      const total = getTotal(0.16);

      const saleData = {
        items: items.map(item => ({
          product_id: item.id,
          quantity: item.quantity,
          unit_price: item.selling_price,
          discount_amount: item.discount_amount || 0,
          total: item.total
        })),
        subtotal: subtotal,
        item_discounts: itemDiscounts,
        global_discount: globalDiscount,
        tax_amount: taxAmount,
        total: total,
        cash_paid: payments.cash,
        mobile_paid: payments.mobile,
        card_paid: payments.card,
        user_id: user.id
      };

      const result = await window.electronAPI.completeSale(saleData);
      
      if (result.success) {
        setLastReceipt(result.receipt_no);
        setShowSuccess(true);
        
        // Print receipt (don't await - let it run in background)
        window.electronAPI.printReceipt(result.sale_id).catch(err => {
          console.error('Print error:', err);
          alert(`Sale completed but print failed: ${err.message}\nYou can reprint from Sales History.`);
        });
        
        // Clear transaction
        clearTransaction();
        
        // Refresh product cache (stock updated)
        await refreshProductCache();
        
        // Hide success message after 3 seconds
        setTimeout(() => setShowSuccess(false), 3000);
      } else {
        alert(`Sale failed: ${result.error}`);
      }
    } catch (error) {
      console.error('Complete sale error:', error);
      alert(`Error: ${error.message}`);
    } finally {
      setIsProcessing(false);
      // Re-focus search after processing completes
      setTimeout(() => {
        const searchInput = document.querySelector('.product-search-input');
        if (searchInput) searchInput.focus();
      }, 100);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Left Panel - Product Search & Results */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'auto', background: '#0F172A' }}>
        <ProductSearch 
          onAddProduct={handleAddProduct} 
          disabled={isProcessing}  // ← Pass disabled state
        />
        
        <div style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 'bold', color: '#94A3B8' }}>
            Quick Tips:
          </h3>
          <ul style={{ fontSize: '0.75rem', color: '#94A3B8', paddingLeft: '1rem' }}>
            <li>Type product name or code to search</li>
            <li>Scan barcode for instant add</li>
            <li>Use ↑↓ arrows + Enter to select from results</li>
            <li>Press F1 to focus search at any time</li>
          </ul>
        </div>
      </div>
      
      {/* Right Panel - Active Transaction */}
      <div style={{ width: '450px', background: '#1E293B', display: 'flex', flexDirection: 'column', overflow: 'auto', padding: '1rem' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 'bold', marginBottom: '1rem', paddingBottom: '0.5rem', borderBottom: '2px solid #334155' }}>
          Current Transaction
        </h2>
        
        <div style={{ flex: 1, overflow: 'auto' }}>
          <ActiveTransaction />
        </div>
        
        <PaymentSection 
          onComplete={handleCompleteSale}
          isProcessing={isProcessing}
        />
      </div>
      
      {/* Success Toast */}
      {showSuccess && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          background: '#10B981',
          color: 'white',
          padding: '1rem',
          borderRadius: '8px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.3)',
          zIndex: 2000,
          animation: 'slideIn 0.3s ease'
        }}>
          ✅ Sale Complete! Receipt #{lastReceipt}
        </div>
      )}
      
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}

// Wrapper with TransactionProvider
function POS() {
  return (
    <TransactionProvider>
      <POSContent />
    </TransactionProvider>
  );
}

export default POS;