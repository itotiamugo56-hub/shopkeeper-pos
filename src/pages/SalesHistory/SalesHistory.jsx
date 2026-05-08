import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import SaleDetails from './SaleDetails';

function SalesHistory() {
  const { user } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [saleDetails, setSaleDetails] = useState({});
  
  // Filters
  const [dateFrom, setDateFrom] = useState(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today.toISOString().slice(0, 10);
  });
  const [dateTo, setDateTo] = useState(() => {
    return new Date().toISOString().slice(0, 10);
  });
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSales, setTotalSales] = useState(0);
  const limit = 20;
  
  // Stats
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    voided: 0,
    printPending: 0
  });

  const loadSales = useCallback(async () => {
    setLoading(true);
    try {
      const offset = (currentPage - 1) * limit;
      const result = await window.electronAPI.getSalesHistory({
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
        status: statusFilter,
        search: searchQuery || null,
        limit,
        offset
      });
      
      if (result.success) {
        setSales(result.data);
        setTotalPages(Math.ceil(result.total / limit));
        setTotalSales(result.total);
      } else {
        console.error('Failed to load sales:', result.error);
      }
      
      // Load stats separately
      const statsResult = await window.electronAPI.getSalesStats({
        dateFrom: dateFrom || null,
        dateTo: dateTo || null
      });
      if (statsResult.success) {
        setStats(statsResult.data);
      }
    } catch (error) {
      console.error('Load sales error:', error);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, statusFilter, searchQuery, currentPage]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  const handleSearch = () => {
    setSearchQuery(searchInput);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    setDateFrom(today.toISOString().slice(0, 10));
    setDateTo(new Date().toISOString().slice(0, 10));
    setStatusFilter('all');
    setSearchInput('');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleReprint = async (saleId) => {
    const result = await window.electronAPI.printReceipt(saleId);
    if (result.success) {
      alert('Receipt sent to printer!');
      loadSales(); // Refresh to update print_retry_count
    } else {
      alert(`Print failed: ${result.error}`);
    }
  };

  const handleVoid = async (saleId) => {
    const reason = prompt('Reason for voiding this sale:');
    if (!reason) return;
    
    if (window.confirm('WARNING: This will return stock to inventory and mark the sale as voided. Cannot be undone. Continue?')) {
      const result = await window.electronAPI.voidSale(saleId, reason, user.id);
      if (result.success) {
        alert('Sale voided successfully');
        loadSales();
        if (expandedId === saleId) {
          setExpandedId(null);
        }
      } else {
        alert(`Failed to void sale: ${result.error}`);
      }
    }
  };

  const toggleExpand = async (saleId) => {
    if (expandedId === saleId) {
      setExpandedId(null);
      return;
    }
    
    // Load details if not already loaded
    if (!saleDetails[saleId]) {
      const result = await window.electronAPI.getSaleDetails(saleId);
      if (result.success) {
        setSaleDetails(prev => ({ ...prev, [saleId]: result.data }));
      }
    }
    
    setExpandedId(saleId);
  };

  const getStatusBadge = (status, printRetryCount) => {
    if (status === 'voided') {
      return <span style={{ background: '#EF4444', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem' }}>VOIDED</span>;
    }
    if (status === 'print_pending') {
      return <span style={{ background: '#F59E0B', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem' }}>⚠️ PRINT PENDING</span>;
    }
    return <span style={{ background: '#10B981', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem' }}>COMPLETED</span>;
  };

  const formatDateTime = (datetime) => {
    const date = new Date(datetime);
    return date.toLocaleString();
  };

  return (
    <div style={{ padding: '2rem', height: '100vh', overflow: 'auto', background: '#0F172A' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>📊 Sales History</h1>
        <p style={{ color: '#94A3B8', fontSize: '0.875rem' }}>View and manage completed transactions</p>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Total Sales</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{stats.total}</div>
        </div>
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Completed</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10B981' }}>{stats.completed}</div>
        </div>
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Voided</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#EF4444' }}>{stats.voided}</div>
        </div>
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Print Pending</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#F59E0B' }}>{stats.printPending}</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
            >
              <option value="all">All</option>
              <option value="completed">Completed</option>
              <option value="voided">Voided</option>
              <option value="print_pending">Print Pending</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>Search</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                placeholder="Receipt # or product name..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
              />
              <button
                onClick={handleSearch}
                style={{ padding: '0.5rem 1rem', background: '#3B82F6', border: 'none', borderRadius: '4px', cursor: 'pointer', color: 'white' }}
              >
                Search
              </button>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            onClick={handleClearFilters}
            style={{ padding: '0.5rem 1rem', background: '#475569', border: 'none', borderRadius: '4px', cursor: 'pointer', color: 'white', fontSize: '0.875rem' }}
          >
            Clear Filters
          </button>
          <div style={{ fontSize: '0.875rem', color: '#94A3B8' }}>
            Showing {sales.length} of {totalSales} sales
          </div>
        </div>
      </div>

      {/* Sales List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#94A3B8' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #334155', borderTopColor: '#10B981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          Loading sales...
        </div>
      ) : sales.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#94A3B8', background: '#1E293B', borderRadius: '8px' }}>
          No sales found for the selected filters.
        </div>
      ) : (
        <div style={{ background: '#1E293B', borderRadius: '8px', overflow: 'hidden' }}>
          {sales.map((sale) => (
            <div key={sale.id} style={{ borderBottom: '1px solid #334155' }}>
              {/* Summary Row */}
              <div
                onClick={() => toggleExpand(sale.id)}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '50px 1fr 150px 120px 100px 80px',
                  alignItems: 'center',
                  padding: '1rem',
                  cursor: 'pointer',
                  background: expandedId === sale.id ? '#334155' : 'transparent',
                  transition: 'background 0.1s'
                }}
              >
                <div style={{ fontSize: '1.25rem' }}>{expandedId === sale.id ? '▼' : '▶'}</div>
                <div>
                  <div style={{ fontWeight: 'bold', fontFamily: 'monospace' }}>{sale.receipt_no}</div>
                  <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{formatDateTime(sale.datetime)}</div>
                </div>
                <div style={{ fontWeight: 'bold' }}>${sale.total.toFixed(2)}</div>
                <div style={{ fontSize: '0.875rem' }}>{sale.cashier_name || 'Unknown'}</div>
                <div>{getStatusBadge(sale.status, sale.print_retry_count)}</div>
                <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{sale.item_count} items</div>
              </div>
              
              {/* Expanded Details */}
              {expandedId === sale.id && (
                <SaleDetails
                  sale={sale}
                  items={saleDetails[sale.id] || []}
                  onReprint={() => handleReprint(sale.id)}
                  onVoid={() => handleVoid(sale.id)}
                  canVoid={user?.role === 'admin' && sale.status !== 'voided'}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
          <button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            style={{
              padding: '0.5rem 1rem',
              background: currentPage === 1 ? '#475569' : '#3B82F6',
              border: 'none',
              borderRadius: '4px',
              cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
              color: 'white'
            }}
          >
            Previous
          </button>
          <span style={{ padding: '0.5rem 1rem', background: '#1E293B', borderRadius: '4px' }}>
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            style={{
              padding: '0.5rem 1rem',
              background: currentPage === totalPages ? '#475569' : '#3B82F6',
              border: 'none',
              borderRadius: '4px',
              cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
              color: 'white'
            }}
          >
            Next
          </button>
        </div>
      )}
      
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default SalesHistory;