import React, { useState, useEffect } from 'react';
import { useTransaction } from '../../contexts/TransactionContext';

function PaymentSection({ onComplete, isProcessing }) {
  const { items, getTotal } = useTransaction();
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountReceived, setAmountReceived] = useState('');
  const [change, setChange] = useState(0);
  
  const total = getTotal(0.16);

  useEffect(() => {
    // Auto-fill amount received for mobile/card (exact total)
    if (paymentMethod !== 'cash') {
      setAmountReceived(total.toFixed(2));
    }
  }, [paymentMethod, total]);

  useEffect(() => {
    const received = parseFloat(amountReceived) || 0;
    if (paymentMethod === 'cash') {
      setChange(Math.max(0, received - total));
    } else {
      setChange(0);
    }
  }, [amountReceived, total, paymentMethod]);

  const canComplete = () => {
    if (isProcessing) return false;
    if (!items || items.length === 0) return false;
    if (paymentMethod === 'cash') {
      const received = parseFloat(amountReceived) || 0;
      return received >= total;
    }
    return true;
  };

  const handleComplete = () => {
    if (!canComplete()) return;
    
    const payments = {
      cash: paymentMethod === 'cash' ? parseFloat(amountReceived) : 0,
      mobile: paymentMethod === 'mobile' ? total : 0,
      card: paymentMethod === 'card' ? total : 0
    };
    
    onComplete(payments, parseFloat(amountReceived) || total);
  };

  return (
    <div style={{ borderTop: '2px solid #334155', paddingTop: '1rem' }}>
      <h3 style={{ marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 'bold' }}>Payment Method</h3>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginBottom: '1rem' }}>
        <button
          onClick={() => setPaymentMethod('cash')}
          style={{
            padding: '0.75rem',
            background: paymentMethod === 'cash' ? '#10B981' : '#1E293B',
            border: paymentMethod === 'cash' ? '2px solid #10B981' : '1px solid #334155',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: 'bold',
            color: paymentMethod === 'cash' ? 'white' : '#94A3B8'
          }}
        >
          💵 CASH
        </button>
        <button
          onClick={() => setPaymentMethod('mobile')}
          style={{
            padding: '0.75rem',
            background: paymentMethod === 'mobile' ? '#10B981' : '#1E293B',
            border: paymentMethod === 'mobile' ? '2px solid #10B981' : '1px solid #334155',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: 'bold',
            color: paymentMethod === 'mobile' ? 'white' : '#94A3B8'
          }}
        >
          📱 MOBILE
        </button>
        <button
          onClick={() => setPaymentMethod('card')}
          style={{
            padding: '0.75rem',
            background: paymentMethod === 'card' ? '#10B981' : '#1E293B',
            border: paymentMethod === 'card' ? '2px solid #10B981' : '1px solid #334155',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: 'bold',
            color: paymentMethod === 'card' ? 'white' : '#94A3B8'
          }}
        >
          💳 CARD
        </button>
      </div>

      {paymentMethod === 'cash' && (
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
            Amount Received
          </label>
          <input
            type="number"
            step="0.01"
            value={amountReceived}
            onChange={(e) => setAmountReceived(e.target.value)}
            placeholder="0.00"
            autoFocus={paymentMethod === 'cash'}
            style={{
              width: '100%',
              padding: '0.75rem',
              fontSize: '1.25rem',
              fontWeight: 'bold',
              borderRadius: '8px',
              border: '1px solid #334155',
              background: '#0F172A',
              color: '#F8FAFC',
              textAlign: 'right'
            }}
          />
        </div>
      )}

      {paymentMethod === 'cash' && change > 0 && (
        <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#1E293B', borderRadius: '8px', textAlign: 'center' }}>
          <span style={{ fontSize: '0.875rem', color: '#94A3B8' }}>Change Due</span>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10B981' }}>${change.toFixed(2)}</div>
        </div>
      )}

      <button
        onClick={handleComplete}
        disabled={!canComplete() || isProcessing}
        style={{
          width: '100%',
          padding: '1rem',
          background: canComplete() && !isProcessing ? '#10B981' : '#475569',
          border: 'none',
          borderRadius: '8px',
          cursor: canComplete() && !isProcessing ? 'pointer' : 'not-allowed',
          fontWeight: 'bold',
          fontSize: '1.125rem',
          color: 'white'
        }}
      >
        {isProcessing ? (
          <span>Processing...</span>
        ) : (
          <span>🖨️ PRINT & COMPLETE</span>
        )}
      </button>
    </div>
  );
}

export default PaymentSection;