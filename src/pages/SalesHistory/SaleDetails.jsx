import React from 'react';

function SaleDetails({ sale, items, onReprint, onVoid, canVoid }) {
  return (
    <div style={{ padding: '1rem 1rem 1rem 3rem', background: '#0F172A', borderTop: '1px solid #334155' }}>
      {/* Items Table */}
      <div style={{ marginBottom: '1rem' }}>
        <h4 style={{ fontSize: '0.875rem', fontWeight: 'bold', marginBottom: '0.5rem', color: '#94A3B8' }}>Items Sold</h4>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #334155', textAlign: 'left', fontSize: '0.75rem', color: '#94A3B8' }}>
              <th style={{ padding: '0.25rem' }}>Qty</th>
              <th>Product</th>
              <th style={{ textAlign: 'right' }}>Price</th>
              <th style={{ textAlign: 'right' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ padding: '1rem', textAlign: 'center', color: '#94A3B8' }}>Loading items...</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #334155', fontSize: '0.875rem' }}>
                  <td style={{ padding: '0.5rem 0.25rem' }}>{item.quantity}×</td>
                  <td>
                    {item.name}
                    {item.code && <span style={{ marginLeft: '0.5rem', fontSize: '0.7rem', color: '#94A3B8' }}>({item.code})</span>}
                    {item.discount_amount > 0 && (
                      <div style={{ fontSize: '0.7rem', color: '#10B981' }}>Discount: -${item.discount_amount.toFixed(2)}</div>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>${item.unit_price.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 'bold' }}>${item.total.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Payment Breakdown */}
      <div style={{ marginBottom: '1rem', padding: '0.5rem', background: '#1E293B', borderRadius: '4px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '0.5rem' }}>
          <div>
            <span style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Cash</span>
            <div style={{ fontWeight: 'bold' }}>${sale.cash_paid?.toFixed(2) || '0.00'}</div>
          </div>
          <div>
            <span style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Mobile Money</span>
            <div style={{ fontWeight: 'bold' }}>${sale.mobile_paid?.toFixed(2) || '0.00'}</div>
          </div>
          <div>
            <span style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Card</span>
            <div style={{ fontWeight: 'bold' }}>${sale.card_paid?.toFixed(2) || '0.00'}</div>
          </div>
        </div>
        
        {/* Tax & Discount Breakdown */}
        <div style={{ fontSize: '0.75rem', color: '#94A3B8', borderTop: '1px solid #334155', paddingTop: '0.5rem' }}>
          <div>Subtotal: ${sale.subtotal?.toFixed(2)}</div>
          {sale.discount_total > 0 && <div>Discount: -${sale.discount_total?.toFixed(2)}</div>}
          <div>Tax (16%): ${sale.tax_amount?.toFixed(2)}</div>
        </div>
      </div>

      {/* Void Reason */}
      {sale.status === 'voided' && sale.void_reason && (
        <div style={{ marginBottom: '1rem', padding: '0.5rem', background: '#EF444420', borderRadius: '4px', borderLeft: '3px solid #EF4444' }}>
          <span style={{ fontSize: '0.7rem', color: '#EF4444' }}>Void Reason:</span>
          <div style={{ fontSize: '0.875rem' }}>{sale.void_reason}</div>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
        <button
          onClick={onReprint}
          style={{
            padding: '0.5rem 1rem',
            background: '#3B82F6',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            color: 'white',
            fontSize: '0.875rem'
          }}
        >
          🖨️ Reprint Receipt
        </button>
        {canVoid && (
          <button
            onClick={onVoid}
            style={{
              padding: '0.5rem 1rem',
              background: '#EF4444',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              color: 'white',
              fontSize: '0.875rem'
            }}
          >
            ❌ Void Sale
          </button>
        )}
      </div>
    </div>
  );
}

export default SaleDetails;