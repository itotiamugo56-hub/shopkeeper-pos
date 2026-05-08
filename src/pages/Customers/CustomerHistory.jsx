import React, { useState, useEffect } from 'react';

function CustomerHistory({ customer, onClose }) {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHistory = async () => {
      setLoading(true);
      try {
        const result = await window.electronAPI.customers.getHistory(customer.id);
        if (result.success) {
          setSales(result.data);
        }
      } catch (error) {
        console.error('Load history error:', error);
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, [customer.id]);

  const formatCurrency = (value) => {
    return `$${parseFloat(value || 0).toFixed(2)}`;
  };

  const formatDate = (datetime) => {
    return new Date(datetime).toLocaleString();
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: '#1E293B',
        borderRadius: '12px',
        width: '800px',
        maxWidth: '90%',
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          padding: '1rem',
          borderBottom: '1px solid #334155',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Purchase History</h2>
            <p style={{ fontSize: '0.875rem', color: '#94A3B8' }}>{customer.name}</p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94A3B8',
              fontSize: '1.5rem',
              cursor: 'pointer'
            }}
          >
            ×
          </button>
        </div>

        {/* Customer Stats */}
        <div style={{
          padding: '1rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '1rem',
          background: '#0F172A',
          margin: '1rem',
          borderRadius: '8px'
        }}>
          <div>
            <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Total Spent</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#10B981' }}>{formatCurrency(customer.total_spent)}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Total Visits</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{customer.visit_count || 0}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Phone</div>
            <div style={{ fontSize: '0.875rem' }}>{customer.phone || '-'}</div>
          </div>
        </div>

        {/* Sales List */}
        <div style={{ padding: '0 1rem 1rem 1rem', overflow: 'auto', flex: 1 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>Loading purchase history...</div>
          ) : sales.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>No purchase history</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #334155', textAlign: 'left' }}>
                  <th style={{ padding: '0.5rem' }}>Date</th>
                  <th>Receipt #</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th>Status</th>
                  <th>Cashier</th>
                </tr>
              </thead>
              <tbody>
                {sales.map(sale => (
                  <tr key={sale.id} style={{ borderBottom: '1px solid #334155' }}>
                    <td style={{ padding: '0.5rem', fontSize: '0.875rem' }}>{formatDate(sale.datetime)}</td>
                    <td style={{ padding: '0.5rem', fontFamily: 'monospace' }}>{sale.receipt_no}</td>
                    <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 'bold' }}>{formatCurrency(sale.total)}</td>
                    <td style={{ padding: '0.5rem' }}>
                      <span style={{
                        background: sale.status === 'completed' ? '#10B98120' : '#EF444420',
                        color: sale.status === 'completed' ? '#10B981' : '#EF4444',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontSize: '0.7rem'
                      }}>
                        {sale.status.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '0.5rem', fontSize: '0.875rem' }}>{sale.cashier_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '1rem',
          borderTop: '1px solid #334155',
          display: 'flex',
          justifyContent: 'flex-end'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '0.5rem 1rem',
              background: '#475569',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              color: 'white'
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default CustomerHistory;