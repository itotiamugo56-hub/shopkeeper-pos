import React from 'react';

function ClosingReport({ shiftData, cashierSales, topProducts, hourlyBreakdown, selectedDate, isClosed, previousClosing, onClose, onPrint }) {
  const formatCurrency = (value) => {
    return `$${parseFloat(value || 0).toFixed(2)}`;
  };

  const formatNumber = (value) => {
    return parseInt(value || 0).toLocaleString();
  };

  const formatDateTime = (datetime) => {
    if (!datetime) return 'N/A';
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
        maxHeight: '90vh',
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
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>📄 Daily Closing Report</h2>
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

        {/* Report Content */}
        <div style={{ padding: '1.5rem', overflow: 'auto', flex: 1 }}>
          {/* Store Header */}
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold' }}>YOUR STORE NAME</h3>
            <p style={{ fontSize: '0.875rem', color: '#94A3B8' }}>Daily Closing Report</p>
            <p style={{ fontSize: '0.875rem', fontWeight: 'bold' }}>{new Date(selectedDate).toLocaleDateString()}</p>
            {isClosed && previousClosing && (
              <p style={{ fontSize: '0.75rem', color: '#F59E0B', marginTop: '0.5rem' }}>
                ⚠️ This report is for a previously closed day
              </p>
            )}
          </div>

          {/* Summary Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#0F172A', padding: '0.75rem', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Total Sales</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#10B981' }}>{formatCurrency(shiftData.total_sales)}</div>
            </div>
            <div style={{ background: '#0F172A', padding: '0.75rem', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Transactions</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{formatNumber(shiftData.transaction_count)}</div>
            </div>
            <div style={{ background: '#0F172A', padding: '0.75rem', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Average Ticket</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{formatCurrency(shiftData.average_ticket)}</div>
            </div>
            <div style={{ background: '#0F172A', padding: '0.75rem', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Items Sold</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{formatNumber(shiftData.items_sold)}</div>
            </div>
          </div>

          {/* Payment Breakdown */}
          <div style={{ marginBottom: '1rem' }}>
            <h4 style={{ fontSize: '0.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Payment Breakdown</h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <tbody>
                <tr style={{ borderBottom: '1px solid #334155' }}>
                  <td style={{ padding: '0.25rem' }}>Cash</td>
                  <td style={{ textAlign: 'right' }}>{formatCurrency(shiftData.cash_total)}</td>
                  <td style={{ textAlign: 'right', color: '#94A3B8' }}>{shiftData.cash_percentage}%</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #334155' }}>
                  <td style={{ padding: '0.25rem' }}>Mobile Money</td>
                  <td style={{ textAlign: 'right' }}>{formatCurrency(shiftData.mobile_total)}</td>
                  <td style={{ textAlign: 'right', color: '#94A3B8' }}>{shiftData.mobile_percentage}%</td>
                </tr>
                <tr>
                  <td style={{ padding: '0.25rem' }}>Card</td>
                  <td style={{ textAlign: 'right' }}>{formatCurrency(shiftData.card_total)}</td>
                  <td style={{ textAlign: 'right', color: '#94A3B8' }}>{shiftData.card_percentage}%</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Cash Reconciliation */}
          <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#0F172A', borderRadius: '8px' }}>
            <h4 style={{ fontSize: '0.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Cash Reconciliation</h4>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
              <span>Opening Cash:</span>
              <span>{formatCurrency(shiftData.opening_cash || 0)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
              <span>Cash Sales:</span>
              <span>{formatCurrency(shiftData.cash_total)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem', paddingTop: '0.25rem', borderTop: '1px solid #334155' }}>
              <span>Expected Cash:</span>
              <strong>{formatCurrency(shiftData.expected_cash)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
              <span>Actual Cash Counted:</span>
              <strong>{formatCurrency(shiftData.closing_cash)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: shiftData.cash_difference >= 0 ? '#10B981' : '#EF4444' }}>
              <span>Difference:</span>
              <strong>{formatCurrency(shiftData.cash_difference)}</strong>
            </div>
            {shiftData.discrepancy_note && (
              <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#F59E0B' }}>
                Note: {shiftData.discrepancy_note}
              </div>
            )}
          </div>

          {/* Sales by Cashier */}
          {cashierSales.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Sales by Cashier</h4>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #334155' }}>
                    <th style={{ textAlign: 'left', padding: '0.25rem' }}>Cashier</th>
                    <th style={{ textAlign: 'right', padding: '0.25rem' }}>Transactions</th>
                    <th style={{ textAlign: 'right', padding: '0.25rem' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {cashierSales.map((cashier, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #334155' }}>
                      <td style={{ padding: '0.25rem' }}>{cashier.cashier_name}</td>
                      <td style={{ textAlign: 'right', padding: '0.25rem' }}>{formatNumber(cashier.transaction_count)}</td>
                      <td style={{ textAlign: 'right', padding: '0.25rem' }}>{formatCurrency(cashier.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Top Products */}
          {topProducts.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Top 5 Products</h4>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #334155' }}>
                    <th style={{ textAlign: 'left', padding: '0.25rem' }}>Product</th>
                    <th style={{ textAlign: 'right', padding: '0.25rem' }}>Qty</th>
                    <th style={{ textAlign: 'right', padding: '0.25rem' }}>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.slice(0, 5).map((product, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #334155' }}>
                      <td style={{ padding: '0.25rem' }}>{product.name}</td>
                      <td style={{ textAlign: 'right', padding: '0.25rem' }}>{formatNumber(product.quantity_sold)}</td>
                      <td style={{ textAlign: 'right', padding: '0.25rem' }}>{formatCurrency(product.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer */}
          <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.75rem', color: '#94A3B8', borderTop: '1px solid #334155', paddingTop: '1rem' }}>
            <p>Generated by POS System v3.0.0</p>
            <p>{new Date().toLocaleString()}</p>
          </div>
        </div>

        {/* Footer Buttons */}
        <div style={{
          padding: '1rem',
          borderTop: '1px solid #334155',
          display: 'flex',
          gap: '1rem',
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
          <button
            onClick={onPrint}
            style={{
              padding: '0.5rem 1rem',
              background: '#3B82F6',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              color: 'white',
              fontWeight: 'bold'
            }}
          >
            🖨️ Print Report
          </button>
        </div>
      </div>
    </div>
  );
}

export default ClosingReport;