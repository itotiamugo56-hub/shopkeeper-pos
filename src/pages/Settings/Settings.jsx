import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import TaxRates from './TaxRates';
import ReceiptTemplate from './ReceiptTemplate';
import BackupRestore from './BackupRestore';

function Settings() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [dbPath, setDbPath] = useState('');

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI.settings.getAll();
      if (result.success) {
        setSettings(result.data);
      }
      
      // Get database path from Electron (safe way)
      const pathResult = await window.electronAPI.system.getDbPath();
      if (pathResult.success) {
        setDbPath(pathResult.path);
      }
    } catch (error) {
      console.error('Load settings error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (key, value) => {
    setSaving(true);
    try {
      const result = await window.electronAPI.settings.set(key, value);
      if (result.success) {
        setSettings(prev => ({ ...prev, [key]: value }));
        setMessage({ type: 'success', text: 'Setting saved successfully' });
        setTimeout(() => setMessage(null), 3000);
      } else {
        setMessage({ type: 'error', text: result.error });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save setting' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '2rem' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #334155', borderTopColor: '#10B981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p>Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', height: '100vh', overflow: 'auto', background: '#0F172A' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>⚙️ System Settings</h1>
        <p style={{ color: '#94A3B8', fontSize: '0.875rem' }}>Configure system preferences, tax rates, and receipt templates</p>
      </div>

      {/* Message Toast */}
      {message && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          background: message.type === 'success' ? '#10B981' : '#EF4444',
          color: 'white',
          padding: '0.75rem 1rem',
          borderRadius: '8px',
          zIndex: 1000,
          animation: 'slideIn 0.3s ease'
        }}>
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid #334155', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button
          onClick={() => setActiveTab('general')}
          style={{
            padding: '0.5rem 1rem',
            background: activeTab === 'general' ? '#334155' : 'transparent',
            border: 'none',
            borderRadius: '4px 4px 0 0',
            cursor: 'pointer',
            color: activeTab === 'general' ? '#10B981' : '#94A3B8',
            fontWeight: activeTab === 'general' ? 'bold' : 'normal'
          }}
        >
          General
        </button>
        <button
          onClick={() => setActiveTab('taxes')}
          style={{
            padding: '0.5rem 1rem',
            background: activeTab === 'taxes' ? '#334155' : 'transparent',
            border: 'none',
            borderRadius: '4px 4px 0 0',
            cursor: 'pointer',
            color: activeTab === 'taxes' ? '#10B981' : '#94A3B8',
            fontWeight: activeTab === 'taxes' ? 'bold' : 'normal'
          }}
        >
          Tax Rates
        </button>
        <button
          onClick={() => setActiveTab('receipt')}
          style={{
            padding: '0.5rem 1rem',
            background: activeTab === 'receipt' ? '#334155' : 'transparent',
            border: 'none',
            borderRadius: '4px 4px 0 0',
            cursor: 'pointer',
            color: activeTab === 'receipt' ? '#10B981' : '#94A3B8',
            fontWeight: activeTab === 'receipt' ? 'bold' : 'normal'
          }}
        >
          Receipt Template
        </button>
        <button
          onClick={() => setActiveTab('backup')}
          style={{
            padding: '0.5rem 1rem',
            background: activeTab === 'backup' ? '#334155' : 'transparent',
            border: 'none',
            borderRadius: '4px 4px 0 0',
            cursor: 'pointer',
            color: activeTab === 'backup' ? '#10B981' : '#94A3B8',
            fontWeight: activeTab === 'backup' ? 'bold' : 'normal'
          }}
        >
          Backup & Restore
        </button>
      </div>

      {/* General Settings Tab */}
      {activeTab === 'general' && (
        <div style={{ maxWidth: '600px' }}>
          <div style={{ background: '#1E293B', padding: '1.5rem', borderRadius: '8px', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Store Information</h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
                Store Name
              </label>
              <input
                type="text"
                value={settings.app_name || ''}
                onChange={(e) => handleSave('app_name', e.target.value)}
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
                Low Stock Alert Threshold (Global)
              </label>
              <input
                type="number"
                value={settings.low_stock_alert_global || 5}
                onChange={(e) => handleSave('low_stock_alert_global', parseInt(e.target.value))}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '4px',
                  border: '1px solid #334155',
                  background: '#0F172A',
                  color: 'white'
                }}
              />
              <p style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '0.25rem' }}>
                Products with stock below this threshold will show low stock warnings
              </p>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings.customer_loyalty_enabled === '1' || settings.customer_loyalty_enabled === 1 || settings.customer_loyalty_enabled === true}
                  onChange={(e) => handleSave('customer_loyalty_enabled', e.target.checked ? '1' : '0')}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <span>Enable Customer Loyalty Program</span>
              </label>
              <p style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '0.25rem', marginLeft: '1.5rem' }}>
                When enabled, customer management features will appear in the sidebar
              </p>
            </div>
          </div>

          <div style={{ background: '#1E293B', padding: '1.5rem', borderRadius: '8px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>System Information</h3>
            <div style={{ marginBottom: '0.5rem' }}>
              <span style={{ color: '#94A3B8' }}>Version:</span>
              <span style={{ marginLeft: '0.5rem' }}>{settings.version || '6.0.0'}</span>
            </div>
            <div style={{ marginBottom: '0.5rem' }}>
              <span style={{ color: '#94A3B8' }}>Database Path:</span>
              <span style={{ marginLeft: '0.5rem', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                {dbPath || 'Loading...'}
              </span>
            </div>
            <div>
              <span style={{ color: '#94A3B8' }}>Offline Mode:</span>
              <span style={{ marginLeft: '0.5rem', color: '#10B981' }}>✓ Active</span>
            </div>
          </div>
        </div>
      )}

      {/* Tax Rates Tab */}
      {activeTab === 'taxes' && <TaxRates />}

      {/* Receipt Template Tab */}
      {activeTab === 'receipt' && <ReceiptTemplate settings={settings} onSave={handleSave} saving={saving} />}

      {/* Backup & Restore Tab */}
      {activeTab === 'backup' && <BackupRestore />}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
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

export default Settings;