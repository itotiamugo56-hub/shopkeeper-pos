import React, { useState, useEffect } from 'react';

function TaxRates() {
  const [taxRates, setTaxRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRate, setEditingRate] = useState(null);
  const [formData, setFormData] = useState({ name: '', rate: '', is_default: false });

  const loadTaxRates = async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI.tax.getAll();
      if (result.success) {
        setTaxRates(result.data);
      }
    } catch (error) {
      console.error('Load tax rates error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTaxRates();
  }, []);

  const handleSave = async () => {
    if (!formData.name || !formData.rate) {
      alert('Please fill all fields');
      return;
    }

    let result;
    if (editingRate) {
      result = await window.electronAPI.tax.update(editingRate.id, formData);
    } else {
      result = await window.electronAPI.tax.create(formData);
    }

    if (result.success) {
      await loadTaxRates();
      setShowModal(false);
      setEditingRate(null);
      setFormData({ name: '', rate: '', is_default: false });
      alert(editingRate ? 'Tax rate updated!' : 'Tax rate created!');
    } else {
      alert(`Error: ${result.error}`);
    }
  };

  const handleSetDefault = async (id) => {
    if (window.confirm('Set this as the default tax rate?')) {
      const result = await window.electronAPI.tax.setDefault(id);
      if (result.success) {
        await loadTaxRates();
        alert('Default tax rate updated');
      } else {
        alert(`Error: ${result.error}`);
      }
    }
  };

  const handleDeleteRate = async (id, name) => {
    if (window.confirm(`Delete tax rate "${name}"?`)) {
      const result = await window.electronAPI.tax.delete(id);
      if (result.success) {
        await loadTaxRates();
        alert('Tax rate deleted');
      } else {
        alert(`Error: ${result.error}`);
      }
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>Loading tax rates...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 'bold' }}>Tax Rates</h3>
        <button
          onClick={() => {
            setEditingRate(null);
            setFormData({ name: '', rate: '', is_default: false });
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
          + Add Tax Rate
        </button>
      </div>

      <div style={{ background: '#1E293B', borderRadius: '8px', overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#334155', textAlign: 'left' }}>
              <th style={{ padding: '0.75rem' }}>Name</th>
              <th>Rate (%)</th>
              <th>Status</th>
              <th style={{ textAlign: 'center' }}>Actions</th>
             </tr>
          </thead>
          <tbody>
            {taxRates.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                  No tax rates configured
                 </td>
               </tr>
            ) : (
              taxRates.map(rate => (
                <tr key={rate.id} style={{ borderBottom: '1px solid #334155' }}>
                  <td style={{ padding: '0.75rem' }}>{rate.name}</td>
                  <td style={{ padding: '0.75rem' }}>{rate.rate}%</td>
                  <td style={{ padding: '0.75rem' }}>
                    {rate.is_default ? (
                      <span style={{ background: '#10B98120', color: '#10B981', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem' }}>
                        Default
                      </span>
                    ) : (
                      <span style={{ background: '#47556920', color: '#94A3B8', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem' }}>
                        Active
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                      <button
                        onClick={() => {
                          setEditingRate(rate);
                          setFormData({ name: rate.name, rate: rate.rate, is_default: rate.is_default });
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
                      {!rate.is_default && (
                        <button
                          onClick={() => handleSetDefault(rate.id)}
                          style={{
                            background: '#F59E0B',
                            border: 'none',
                            borderRadius: '4px',
                            padding: '4px 8px',
                            cursor: 'pointer',
                            color: 'white',
                            fontSize: '0.7rem'
                          }}
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteRate(rate.id, rate.name)}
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

      {/* Modal */}
      {showModal && (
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
            padding: '2rem',
            borderRadius: '12px',
            width: '400px',
            maxWidth: '90%'
          }}>
            <h2 style={{ marginBottom: '1rem' }}>{editingRate ? 'Edit Tax Rate' : 'Add Tax Rate'}</h2>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
                Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., VAT 16%"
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

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
                Rate (%)
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.rate}
                onChange={(e) => setFormData({ ...formData, rate: parseFloat(e.target.value) })}
                placeholder="16.00"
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

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={formData.is_default}
                  onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <span>Set as default tax rate</span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditingRate(null);
                }}
                style={{
                  padding: '0.5rem 1rem',
                  background: '#475569',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  color: 'white'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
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
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TaxRates;