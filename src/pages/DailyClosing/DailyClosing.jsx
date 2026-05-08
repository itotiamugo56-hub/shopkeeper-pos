import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import CashCountModal from './CashCountModal';
import ClosingReport from './ClosingReport';

function DailyClosing() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date().toISOString().slice(0, 10);
  });
  const [shiftData, setShiftData] = useState(null);
  const [cashierSales, setCashierSales] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [hourlyBreakdown, setHourlyBreakdown] = useState([]);
  const [profitData, setProfitData] = useState(null);
  const [showCashModal, setShowCashModal] = useState(false);
  const [showReportPreview, setShowReportPreview] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isAlreadyClosed, setIsAlreadyClosed] = useState(false);
  const [previousClosing, setPreviousClosing] = useState(null);

  const loadShiftData = useCallback(async () => {
    setLoading(true);
    try {
      // Check if already closed
      const closingCheck = await window.electronAPI.closingCheck(selectedDate);
      setIsAlreadyClosed(closingCheck.isClosed);
      if (closingCheck.isClosed) {
        setPreviousClosing(closingCheck.closingData);
      }

      // Load shift data
      const shiftResult = await window.electronAPI.getShiftData(selectedDate);
      if (shiftResult.success) {
        setShiftData(shiftResult.data);
      }

      // Load cashier sales breakdown
      const cashierResult = await window.electronAPI.getCashierSales(selectedDate);
      if (cashierResult.success) {
        setCashierSales(cashierResult.data);
      }

      // Load top products
      const productsResult = await window.electronAPI.getTopProducts(selectedDate);
      if (productsResult.success) {
        setTopProducts(productsResult.data);
      }

      // Load hourly breakdown
      const hourlyResult = await window.electronAPI.getHourlyBreakdown(selectedDate);
      if (hourlyResult.success) {
        setHourlyBreakdown(hourlyResult.data);
      }

      // Load profit data
      const profitResult = await window.electronAPI.getProfitData(selectedDate);
      if (profitResult.success) {
        setProfitData(profitResult.data);
      }
    } catch (error) {
      console.error('Load shift data error:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadShiftData();
  }, [loadShiftData]);

  const handleCloseShift = async (closingData) => {
    setIsClosing(true);
    try {
      const result = await window.electronAPI.saveClosing({
        ...closingData,
        close_date: selectedDate,
        closed_by_user_id: user.id
      });

      if (result.success) {
        alert('Shift closed successfully! Report generated.');
        await loadShiftData();
        setShowReportPreview(true);
      } else {
        alert(`Failed to close shift: ${result.error}`);
      }
    } catch (error) {
      console.error('Close shift error:', error);
      alert('Error closing shift');
    } finally {
      setIsClosing(false);
      setShowCashModal(false);
    }
  };

  const handlePrintReport = async () => {
    try {
      await window.electronAPI.printClosingReport(selectedDate);
      alert('Report sent to printer!');
    } catch (error) {
      console.error('Print report error:', error);
      alert('Failed to print report');
    }
  };

  const formatCurrency = (value) => {
    return `$${parseFloat(value || 0).toFixed(2)}`;
  };

  const formatNumber = (value) => {
    return parseInt(value || 0).toLocaleString();
  };

  const getProfitMarginColor = (margin) => {
    if (margin >= 40) return '#10B981';
    if (margin >= 25) return '#F59E0B';
    return '#EF4444';
  };

  const getProfitTrend = () => {
    if (!profitData) return null;
    if (profitData.margin >= 40) return 'Excellent';
    if (profitData.margin >= 25) return 'Good';
    if (profitData.margin >= 15) return 'Fair';
    return 'Needs Improvement';
  };

  const getPreviousClosingInfo = () => {
    if (!previousClosing) return null;
    return (
      <div style={{
        background: '#3B82F620',
        borderLeft: '3px solid #3B82F6',
        padding: '0.75rem',
        borderRadius: '4px',
        marginBottom: '1rem'
      }}>
        <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Previous Closing</div>
        <div style={{ fontSize: '0.875rem' }}>
          Closed on {new Date(previousClosing.created_at).toLocaleString()} by {previousClosing.closed_by_name}
        </div>
        <div style={{ fontSize: '0.875rem' }}>
          Opening Cash: {formatCurrency(previousClosing.opening_cash)}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '2rem' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #334155', borderTopColor: '#10B981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p>Loading shift data...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', height: '100vh', overflow: 'auto', background: '#0F172A' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>🔒 Daily Closing</h1>
        <p style={{ color: '#94A3B8', fontSize: '0.875rem' }}>End-of-day reconciliation, profit analytics, and shift closing</p>
      </div>

      {/* Date Selector */}
      <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>Closing Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            max={new Date().toISOString().slice(0, 10)}
            style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
          />
        </div>
        <button
          onClick={loadShiftData}
          style={{ marginTop: '1.25rem', padding: '0.5rem 1rem', background: '#3B82F6', border: 'none', borderRadius: '4px', cursor: 'pointer', color: 'white' }}
        >
          Load
        </button>
      </div>

      {/* Already Closed Warning */}
      {isAlreadyClosed && (
        <div style={{
          background: '#F59E0B20',
          borderLeft: '3px solid #F59E0B',
          padding: '1rem',
          borderRadius: '8px',
          marginBottom: '1rem'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>⚠️ This day has already been closed</div>
          <div style={{ fontSize: '0.875rem', color: '#94A3B8' }}>
            Closed by: {previousClosing?.closed_by_name} on {previousClosing && new Date(previousClosing.created_at).toLocaleString()}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#94A3B8' }}>
            Final cash: {formatCurrency(previousClosing?.closing_cash)} | Difference: {formatCurrency(previousClosing?.cash_difference)}
          </div>
        </div>
      )}

      {/* Previous Closing Info */}
      {getPreviousClosingInfo()}

      {/* Stats Cards */}
      {shiftData && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Total Sales</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10B981' }}>{formatCurrency(shiftData.total_sales)}</div>
          </div>
          <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Transactions</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{formatNumber(shiftData.transaction_count)}</div>
          </div>
          <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Average Ticket</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{formatCurrency(shiftData.average_ticket)}</div>
          </div>
          <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Items Sold</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{formatNumber(shiftData.items_sold)}</div>
          </div>
        </div>
      )}

      {/* PROFIT SECTION - Stripe Grade 2026 */}
      {profitData && (
        <div style={{ 
          background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)', 
          padding: '1.5rem', 
          borderRadius: '16px', 
          marginBottom: '1.5rem',
          border: '1px solid #334155'
        }}>
          {/* Profit Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.25rem' }}>📈</span> Profit Analytics
            </h3>
            <div style={{
              background: `${getProfitMarginColor(profitData.margin)}20`,
              color: getProfitMarginColor(profitData.margin),
              padding: '0.25rem 0.75rem',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: 'bold'
            }}>
              {getProfitTrend()}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', marginBottom: '1.5rem' }}>
            {/* Gross Profit Card */}
            <div style={{ 
              background: '#0F172A', 
              padding: '1rem', 
              borderRadius: '12px',
              borderLeft: '3px solid #3B82F6'
            }}>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8', marginBottom: '0.25rem' }}>Gross Profit</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#3B82F6' }}>
                {formatCurrency(profitData.gross_profit)}
              </div>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '0.25rem' }}>
                Revenue - COGS
              </div>
            </div>

            {/* Net Profit Card */}
            <div style={{ 
              background: '#0F172A', 
              padding: '1rem', 
              borderRadius: '12px',
              borderLeft: '3px solid #10B981'
            }}>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8', marginBottom: '0.25rem' }}>Net Profit</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#10B981' }}>
                {formatCurrency(profitData.net_profit)}
              </div>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '0.25rem' }}>
                After discounts & tax
              </div>
            </div>

            {/* Profit Margin Card with Circular Indicator */}
            <div style={{ 
              background: '#0F172A', 
              padding: '1rem', 
              borderRadius: '12px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8', marginBottom: '0.5rem' }}>Profit Margin</div>
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <svg width="80" height="80" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#334155" strokeWidth="6"/>
                  <circle 
                    cx="40" 
                    cy="40" 
                    r="32" 
                    fill="none" 
                    stroke={getProfitMarginColor(profitData.margin)} 
                    strokeWidth="6"
                    strokeDasharray={`${(profitData.margin / 100) * 201} 201`}
                    strokeLinecap="round"
                    transform="rotate(-90 40 40)"
                  />
                </svg>
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  fontSize: '1.25rem',
                  fontWeight: 'bold',
                  color: getProfitMarginColor(profitData.margin)
                }}>
                  {profitData.margin.toFixed(1)}%
                </div>
              </div>
              <div style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '0.5rem' }}>
                Target: ≥40%
              </div>
            </div>
          </div>

          {/* Profit Breakdown Details */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(2, 1fr)', 
            gap: '0.75rem',
            paddingTop: '1rem',
            borderTop: '1px solid #334155'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
              <span style={{ color: '#94A3B8' }}>Total Revenue:</span>
              <span style={{ fontWeight: 'bold', color: '#10B981' }}>{formatCurrency(profitData.total_revenue)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
              <span style={{ color: '#94A3B8' }}>Cost of Goods Sold:</span>
              <span style={{ fontWeight: 'bold', color: '#EF4444' }}>-{formatCurrency(profitData.cogs)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
              <span style={{ color: '#94A3B8' }}>Discounts Given:</span>
              <span style={{ fontWeight: 'bold', color: '#F59E0B' }}>-{formatCurrency(profitData.total_discounts)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
              <span style={{ color: '#94A3B8' }}>Tax Collected:</span>
              <span style={{ fontWeight: 'bold', color: '#8B5CF6' }}>-{formatCurrency(profitData.total_tax)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Payment Breakdown */}
      {shiftData && (
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Payment Breakdown</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Cash</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{formatCurrency(shiftData.cash_total)}</div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{shiftData.cash_percentage}%</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Mobile Money</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{formatCurrency(shiftData.mobile_total)}</div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{shiftData.mobile_percentage}%</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Card</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{formatCurrency(shiftData.card_total)}</div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{shiftData.card_percentage}%</div>
            </div>
          </div>
        </div>
      )}

      {/* Sales by Cashier */}
      {cashierSales.length > 0 && (
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Sales by Cashier</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #334155', textAlign: 'left', fontSize: '0.75rem', color: '#94A3B8' }}>
                <th style={{ padding: '0.5rem' }}>Cashier</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>Transactions</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>Total Sales</th>
                <th style={{ padding: '0.5rem', textAlign: 'right' }}>Avg per Transaction</th>
               </tr>
            </thead>
            <tbody>
              {cashierSales.map((cashier, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #334155' }}>
                  <td style={{ padding: '0.5rem' }}>{cashier.cashier_name}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right' }}>{formatNumber(cashier.transaction_count)}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 'bold' }}>{formatCurrency(cashier.total)}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right' }}>{formatCurrency(cashier.average)}</td>
                 </tr>
              ))}
            </tbody>
           </table>
        </div>
      )}

      {/* Top Products */}
      {topProducts.length > 0 && (
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Top Selling Products</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #334155', textAlign: 'left', fontSize: '0.75rem', color: '#94A3B8' }}>
                <th style={{ padding: '0.5rem' }}>Rank</th>
                <th>Product</th>
                <th style={{ textAlign: 'right' }}>Quantity</th>
                <th style={{ textAlign: 'right' }}>Revenue</th>
               </tr>
            </thead>
            <tbody>
              {topProducts.map((product, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #334155' }}>
                  <td style={{ padding: '0.5rem' }}>#{idx + 1}</td>
                  <td style={{ padding: '0.5rem' }}>{product.name}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right' }}>{formatNumber(product.quantity_sold)}</td>
                  <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 'bold' }}>{formatCurrency(product.revenue)}</td>
                 </tr>
              ))}
            </tbody>
           </table>
        </div>
      )}

      {/* Hourly Breakdown */}
      {hourlyBreakdown.length > 0 && (
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Hourly Sales Breakdown</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '0.5rem' }}>
            {hourlyBreakdown.map((hour, idx) => (
              <div key={idx} style={{ padding: '0.5rem', background: '#0F172A', borderRadius: '4px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{hour.hour}:00</div>
                <div style={{ fontWeight: 'bold' }}>{formatCurrency(hour.total)}</div>
                <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>{hour.count} sales</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', justifyContent: 'flex-start' }}>
        <button
          onClick={() => setShowReportPreview(true)}
          style={{
            padding: '0.75rem 1.5rem',
            background: '#3B82F6',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '0.875rem',
            color: 'white'
          }}
        >
          🖨️ Preview & Print Report
        </button>
        {!isAlreadyClosed && shiftData && shiftData.total_sales > 0 && (
          <button
            onClick={() => setShowCashModal(true)}
            disabled={isClosing}
            style={{
              padding: '0.75rem 1.5rem',
              background: '#10B981',
              border: 'none',
              borderRadius: '8px',
              cursor: isClosing ? 'not-allowed' : 'pointer',
              fontWeight: 'bold',
              fontSize: '0.875rem',
              color: 'white',
              opacity: isClosing ? 0.6 : 1
            }}
          >
            {isClosing ? 'Closing...' : '🔒 Close Shift'}
          </button>
        )}
      </div>

      {/* Cash Count Modal */}
      {showCashModal && shiftData && (
        <CashCountModal
          expectedCash={shiftData.expected_cash}
          cashSales={shiftData.cash_total}
          onClose={() => setShowCashModal(false)}
          onConfirm={handleCloseShift}
        />
      )}

      {/* Report Preview Modal */}
      {showReportPreview && shiftData && (
        <ClosingReport
          shiftData={shiftData}
          cashierSales={cashierSales}
          topProducts={topProducts}
          hourlyBreakdown={hourlyBreakdown}
          selectedDate={selectedDate}
          isClosed={isAlreadyClosed}
          previousClosing={previousClosing}
          onClose={() => setShowReportPreview(false)}
          onPrint={handlePrintReport}
        />
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default DailyClosing;