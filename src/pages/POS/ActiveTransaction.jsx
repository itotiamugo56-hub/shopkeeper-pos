import React, { useState } from 'react';
import { useTransaction } from '../../contexts/TransactionContext';

function ActiveTransaction() {
  const {
    items,
    updateQuantity,
    removeItem,
    applyItemDiscount,
    voidLastItem,
    getSubtotal,
    getItemDiscountsTotal,
    getGlobalDiscountAmount,
    getTaxableAmount,
    getTaxAmount,
    getTotal,
    discount,
    discountType,
    setDiscount,
    setDiscountType
  } = useTransaction();

  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState(null);

  const subtotal = getSubtotal();
  const itemDiscounts = getItemDiscountsTotal();
  const globalDiscountAmount = getGlobalDiscountAmount();
  const taxableAmount = getTaxableAmount();
  const taxAmount = getTaxAmount(0.16); // 16% VAT default
  const total = getTotal(0.16);

  const handleGlobalDiscount = () => {
    const type = prompt('Discount type? (percentage or fixed)', discountType);
    const value = prompt('Discount amount:', discount);
    if (type && value) {
      setDiscountType(type);
      setDiscount(parseFloat(value));
    }
  };

  const handleItemDiscount = (id) => {
    const amount = prompt('Discount amount for this item:', 0);
    if (amount !== null) {
      applyItemDiscount(id, parseFloat(amount));
    }
  };

  if (items.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>
        <p>No items in current transaction</p>
        <p style={{ fontSize: '0.875rem' }}>Search and add products above</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Transaction Items */}
      <div style={{ flex: 1, overflow: 'auto', marginBottom: '1rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #334155' }}>
              <th style={{ padding: '0.5rem', textAlign: 'left' }}>Item</th>
              <th style={{ padding: '0.5rem', textAlign: 'center', width: '100px' }}>Qty</th>
              <th style={{ padding: '0.5rem', textAlign: 'right', width: '80px' }}>Price</th>
              <th style={{ padding: '0.5rem', textAlign: 'right', width: '80px' }}>Total</th>
              <th style={{ width: '60px' }}></th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} style={{ borderBottom: '1px solid #334155' }}>
                <td style={{ padding: '0.5rem' }}>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{item.name}</div>
                    {item.discount_amount > 0 && (
                      <div style={{ fontSize: '0.75rem', color: '#10B981' }}>
                        Discount: -${item.discount_amount.toFixed(2)}
                      </div>
                    )}
                  </div>
                </td>
                <td style={{ padding: '0.5rem', textAlign: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <button
                      onClick={() => updateQuantity(item.id, -1)}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '4px',
                        background: '#EF4444',
                        border: 'none',
                        color: 'white',
                        cursor: 'pointer',
                        fontSize: '1rem'
                      }}
                    >
                      -
                    </button>
                    <span style={{ minWidth: '30px', textAlign: 'center' }}>{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '4px',
                        background: '#10B981',
                        border: 'none',
                        color: 'white',
                        cursor: 'pointer',
                        fontSize: '1rem'
                      }}
                    >
                      +
                    </button>
                  </div>
                </td>
                <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                  ${item.selling_price.toFixed(2)}
                </td>
                <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 'bold' }}>
                  ${item.total.toFixed(2)}
                </td>
                <td style={{ padding: '0.5rem', textAlign: 'center' }}>
                  <button
                    onClick={() => handleItemDiscount(item.id)}
                    style={{
                      background: '#F59E0B',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '4px 8px',
                      cursor: 'pointer',
                      fontSize: '0.75rem',
                      marginRight: '4px'
                    }}
                  >
                    💸
                  </button>
                  <button
                    onClick={() => removeItem(item.id)}
                    style={{
                      background: '#EF4444',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '4px 8px',
                      cursor: 'pointer',
                      fontSize: '0.75rem'
                    }}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Transaction Summary */}
      <div style={{ borderTop: '2px solid #334155', paddingTop: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span>Subtotal:</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        {itemDiscounts > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: '#10B981' }}>
            <span>Item Discounts:</span>
            <span>-${itemDiscounts.toFixed(2)}</span>
          </div>
        )}
        {globalDiscountAmount > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: '#10B981' }}>
            <span>Global Discount ({discountType === 'percentage' ? `${discount}%` : `$${discount}`}):</span>
            <span>-${globalDiscountAmount.toFixed(2)}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span>Taxable Amount:</span>
          <span>${taxableAmount.toFixed(2)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span>VAT (16%):</span>
          <span>${taxAmount.toFixed(2)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #334155', fontSize: '1.25rem', fontWeight: 'bold' }}>
          <span>TOTAL:</span>
          <span style={{ color: '#10B981' }}>${total.toFixed(2)}</span>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
          <button
            onClick={voidLastItem}
            style={{
              flex: 1,
              padding: '0.5rem',
              background: '#F59E0B',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Undo Last
          </button>
          <button
            onClick={handleGlobalDiscount}
            style={{
              flex: 1,
              padding: '0.5rem',
              background: '#3B82F6',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Add Discount
          </button>
        </div>
      </div>
    </div>
  );
}

export default ActiveTransaction;