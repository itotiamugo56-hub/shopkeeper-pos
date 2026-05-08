import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import CustomerForm from './CustomerForm';
import CustomerHistory from './CustomerHistory';

function Customers() {
  const { user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showHistory, setShowHistory] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI.customers.getAll();
      if (result.success) {
        setCustomers(result.data);
      }
    } catch (error) {
      console.error('Load customers error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleSave = async (customerData) => {
    let result;
    if (editingCustomer) {
      result = await window.electronAPI.customers.update(editingCustomer.id, customerData);
    } else {
      result = await window.electronAPI.customers.create(customerData);
    }

    if (result.success) {
      await loadCustomers();
      setShowModal(false);
      setEditingCustomer(null);
      alert(editingCustomer ? 'Customer updated!' : 'Customer added!');
    } else {
      alert(`Error: ${result.error}`);
    }
  };

  const handleDeleteCustomer = async (id, name) => {
    if (window.confirm(`Delete customer "${name}"? This will not delete their sales history.`)) {
      const result = await window.electronAPI.customers.delete(id);
      if (result.success) {
        await loadCustomers();
        alert('Customer deleted');
      } else {
        alert(`Error: ${result.error}`);
      }
    }
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.phone && c.phone.includes(searchTerm))
  );

  const formatCurrency = (value) => {
    return `$${parseFloat(value || 0).toFixed(2)}`;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '2rem' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #334155', borderTopColor: '#10B981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p>Loading customers...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', height: '100vh', overflow: 'auto', background: '#0F172A' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>👥 Customer Management</h1>
        <p style={{ color: '#94A3B8', fontSize: '0.875rem' }}>Manage customer information and loyalty tracking</p>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Total Customers</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{customers.length}</div>
        </div>
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Total Spent</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10B981' }}>
            {formatCurrency(customers.reduce((sum, c) => sum + (c.total_spent || 0), 0))}
          </div>
        </div>
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Average per Customer</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
            {formatCurrency(customers.length ? customers.reduce((sum, c) => sum + (c.total_spent || 0), 0) / customers.length : 0)}
          </div>
        </div>
      </div>

      {/* Actions Bar */}
      <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <input
              type="text"
              placeholder="🔍 Search by name or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '4px',
                border: '1px solid #334155',
                background: '#0F172A',
                color: 'white'
              }}
            />
          </div>
          <button
            onClick={() => {
              setEditingCustomer(null);
              setShowModal(true);
            }}
            style={{
              padding: '0.5rem 1rem',
              background: '#10B981',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              color: 'white',
              fontWeight: 'bold'
            }}
          >
            + Add Customer
          </button>
        </div>
      </div>

      {/* Customers Table */}
      <div style={{ background: '#1E293B', borderRadius: '8px', overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#334155', textAlign: 'left' }}>
              <th style={{ padding: '0.75rem' }}>Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Total Spent</th>
              <th>Visits</th>
              <th>Last Visit</th>
              <th style={{ textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCustomers.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                  No customers found
                </td>
              </tr>
            ) : (
              filteredCustomers.map(customer => (
                <tr key={customer.id} style={{ borderBottom: '1px solid #334155' }}>
                  <td style={{ padding: '0.75rem', fontWeight: 'bold' }}>{customer.name}</td>
                  <td style={{ padding: '0.75rem' }}>{customer.phone || '-'}</td>
                  <td style={{ padding: '0.75rem' }}>{customer.email || '-'}</td>
                  <td style={{ padding: '0.75rem', color: '#10B981', fontWeight: 'bold' }}>{formatCurrency(customer.total_spent)}</td>
                  <td style={{ padding: '0.75rem' }}>{customer.visit_count || 0}</td>
                  <td style={{ padding: '0.75rem', fontSize: '0.75rem', color: '#94A3B8' }}>
                    {customer.last_visit ? new Date(customer.last_visit).toLocaleDateString() : '-'}
                  </td>
                  <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                      <button
                        onClick={() => {
                          setSelectedCustomer(customer);
                          setShowHistory(true);
                        }}
                        style={{
                          background: '#8B5CF6',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '4px 8px',
                          cursor: 'pointer',
                          color: 'white',
                          fontSize: '0.7rem'
                        }}
                      >
                        History
                      </button>
                      <button
                        onClick={() => {
                          setEditingCustomer(customer);
                          setShowModal(true);
                        }}
                        style={{
                          background: '#3B82F6',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '4px 8px',
                          cursor: 'pointer',
                          color: 'white',
                          fontSize: '0.7rem'
                        }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteCustomer(customer.id, customer.name)}
                        style={{
                          background: '#EF4444',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '4px 8px',
                          cursor: 'pointer',
                          color: 'white',
                          fontSize: '0.7rem'
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Customer Form Modal */}
      {showModal && (
        <CustomerForm
          customer={editingCustomer}
          onSave={handleSave}
          onClose={() => {
            setShowModal(false);
            setEditingCustomer(null);
          }}
        />
      )}

      {/* Customer History Modal */}
      {showHistory && selectedCustomer && (
        <CustomerHistory
          customer={selectedCustomer}
          onClose={() => {
            setShowHistory(false);
            setSelectedCustomer(null);
          }}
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

export default Customers;