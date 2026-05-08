import React, { useState, useEffect } from 'react';
import { useAuth } from './contexts/AuthContext';
import Login from './pages/Login/Login';
import Inventory from './pages/Inventory/Inventory';
import POS from './pages/POS/POS';
import SalesHistory from './pages/SalesHistory/SalesHistory';
import DailyClosing from './pages/DailyClosing/DailyClosing';
import Staff from './pages/Staff/Staff';
import Settings from './pages/Settings/Settings';
import Customers from './pages/Customers/Customers';

// This component handles the authenticated app (requires AuthProvider)
function AuthenticatedApp() {
  const { user, logout } = useAuth();
  const [currentPage, setCurrentPage] = useState('pos');
  const [customerLoyaltyEnabled, setCustomerLoyaltyEnabled] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Load settings to check if customer loyalty is enabled
  const loadSettings = async () => {
    try {
      const result = await window.electronAPI.settings.getAll();
      if (result.success) {
        const enabled = result.data.customer_loyalty_enabled === '1' || 
                       result.data.customer_loyalty_enabled === 1 || 
                       result.data.customer_loyalty_enabled === true;
        setCustomerLoyaltyEnabled(enabled);
        console.log('[App] Customer loyalty enabled:', enabled);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setSettingsLoaded(true);
    }
  };

  useEffect(() => {
    loadSettings();
    
    // Listen for storage changes (in case settings updated in another tab)
    const handleStorageChange = () => {
      loadSettings();
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Also refresh when page becomes visible (user returns from settings)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadSettings();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  if (!user) {
    return <Login />;
  }

  const canAccess = (allowedRoles) => {
    return allowedRoles.includes(user?.role);
  };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar - Updated with ShopKeeper Branding */}
      <div style={{ width: '260px', background: '#1E293B', display: 'flex', flexDirection: 'column' }}>
        
        {/* Brand Header - Updated */}
        <div style={{ 
          padding: '1.5rem', 
          borderBottom: '1px solid #334155',
          background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
            {/* App Icon */}
            <img 
              src="/icons/512.png" 
              alt="ShopKeeper" 
              style={{ 
                width: '32px', 
                height: '32px', 
                borderRadius: '8px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
              }}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#10B981' }}>ShopKeeper</h2>
          </div>
          <p style={{ fontSize: '0.65rem', color: '#94A3B8', marginTop: '0.25rem', letterSpacing: '0.3px' }}>
            Offline-First POS • v6.0.0
          </p>
        </div>
        
        {/* Navigation - Updated with icons and active state */}
        <nav style={{ flex: 1, padding: '1rem 0' }}>
          <button
            onClick={() => setCurrentPage('pos')}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '0.75rem 1.5rem',
              background: currentPage === 'pos' ? '#334155' : 'transparent',
              border: 'none',
              borderLeft: currentPage === 'pos' ? '3px solid #10B981' : '3px solid transparent',
              color: currentPage === 'pos' ? '#10B981' : '#94A3B8',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: currentPage === 'pos' ? 'bold' : 'normal',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              if (currentPage !== 'pos') e.currentTarget.style.background = '#33415540';
            }}
            onMouseLeave={(e) => {
              if (currentPage !== 'pos') e.currentTarget.style.background = 'transparent';
            }}
          >
            🛒 POS Register
          </button>
          
          <button
            onClick={() => setCurrentPage('inventory')}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '0.75rem 1.5rem',
              background: currentPage === 'inventory' ? '#334155' : 'transparent',
              border: 'none',
              borderLeft: currentPage === 'inventory' ? '3px solid #10B981' : '3px solid transparent',
              color: currentPage === 'inventory' ? '#10B981' : '#94A3B8',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: currentPage === 'inventory' ? 'bold' : 'normal',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              if (currentPage !== 'inventory') e.currentTarget.style.background = '#33415540';
            }}
            onMouseLeave={(e) => {
              if (currentPage !== 'inventory') e.currentTarget.style.background = 'transparent';
            }}
          >
            📦 Inventory
          </button>
          
          <button
            onClick={() => setCurrentPage('sales')}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '0.75rem 1.5rem',
              background: currentPage === 'sales' ? '#334155' : 'transparent',
              border: 'none',
              borderLeft: currentPage === 'sales' ? '3px solid #10B981' : '3px solid transparent',
              color: currentPage === 'sales' ? '#10B981' : '#94A3B8',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: currentPage === 'sales' ? 'bold' : 'normal',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              if (currentPage !== 'sales') e.currentTarget.style.background = '#33415540';
            }}
            onMouseLeave={(e) => {
              if (currentPage !== 'sales') e.currentTarget.style.background = 'transparent';
            }}
          >
            📊 Sales History
          </button>
          
          {canAccess(['admin']) && (
            <button
              onClick={() => setCurrentPage('closing')}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '0.75rem 1.5rem',
                background: currentPage === 'closing' ? '#334155' : 'transparent',
                border: 'none',
                borderLeft: currentPage === 'closing' ? '3px solid #10B981' : '3px solid transparent',
                color: currentPage === 'closing' ? '#10B981' : '#94A3B8',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: currentPage === 'closing' ? 'bold' : 'normal',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                if (currentPage !== 'closing') e.currentTarget.style.background = '#33415540';
              }}
              onMouseLeave={(e) => {
                if (currentPage !== 'closing') e.currentTarget.style.background = 'transparent';
              }}
            >
              🔒 Daily Closing
            </button>
          )}
          
          {canAccess(['admin']) && (
            <button
              onClick={() => setCurrentPage('staff')}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '0.75rem 1.5rem',
                background: currentPage === 'staff' ? '#334155' : 'transparent',
                border: 'none',
                borderLeft: currentPage === 'staff' ? '3px solid #10B981' : '3px solid transparent',
                color: currentPage === 'staff' ? '#10B981' : '#94A3B8',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: currentPage === 'staff' ? 'bold' : 'normal',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                if (currentPage !== 'staff') e.currentTarget.style.background = '#33415540';
              }}
              onMouseLeave={(e) => {
                if (currentPage !== 'staff') e.currentTarget.style.background = 'transparent';
              }}
            >
              👥 Staff Management
            </button>
          )}
          
          {canAccess(['admin']) && (
            <button
              onClick={() => setCurrentPage('settings')}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '0.75rem 1.5rem',
                background: currentPage === 'settings' ? '#334155' : 'transparent',
                border: 'none',
                borderLeft: currentPage === 'settings' ? '3px solid #10B981' : '3px solid transparent',
                color: currentPage === 'settings' ? '#10B981' : '#94A3B8',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: currentPage === 'settings' ? 'bold' : 'normal',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                if (currentPage !== 'settings') e.currentTarget.style.background = '#33415540';
              }}
              onMouseLeave={(e) => {
                if (currentPage !== 'settings') e.currentTarget.style.background = 'transparent';
              }}
            >
              ⚙️ Settings
            </button>
          )}
          
          {/* Customer Loyalty Button - Conditionally rendered */}
          {canAccess(['admin']) && customerLoyaltyEnabled && (
            <button
              onClick={() => setCurrentPage('customers')}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '0.75rem 1.5rem',
                background: currentPage === 'customers' ? '#334155' : 'transparent',
                border: 'none',
                borderLeft: currentPage === 'customers' ? '3px solid #10B981' : '3px solid transparent',
                color: currentPage === 'customers' ? '#10B981' : '#94A3B8',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: currentPage === 'customers' ? 'bold' : 'normal',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                if (currentPage !== 'customers') e.currentTarget.style.background = '#33415540';
              }}
              onMouseLeave={(e) => {
                if (currentPage !== 'customers') e.currentTarget.style.background = 'transparent';
              }}
            >
              👥 Customers
            </button>
          )}
        </nav>
        
        {/* User Section */}
        <div style={{ 
          padding: '1rem', 
          borderTop: '1px solid #334155',
          background: '#0F172A'
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.75rem',
            marginBottom: '0.75rem',
            padding: '0.5rem',
            background: '#1E293B',
            borderRadius: '8px'
          }}>
            <div style={{
              width: '32px',
              height: '32px',
              background: '#10B98120',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1rem'
            }}>
              {user?.role === 'admin' ? '👑' : '👤'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#F8FAFC' }}>
                {user?.full_name}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#94A3B8' }}>
                {user?.role === 'admin' ? 'Administrator' : 'Cashier'}
              </div>
            </div>
          </div>
          
          <button
            onClick={logout}
            style={{
              width: '100%',
              padding: '0.5rem',
              background: '#EF4444',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              color: 'white',
              fontSize: '0.75rem',
              fontWeight: 'bold',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = '#DC2626'}
            onMouseLeave={(e) => e.currentTarget.style.background = '#EF4444'}
          >
            🚪 Logout
          </button>
        </div>
      </div>
      
      {/* Main Content */}
      <div style={{ flex: 1, overflow: 'auto', background: '#0F172A' }}>
        {currentPage === 'pos' && <POS />}
        {currentPage === 'inventory' && <Inventory />}
        {currentPage === 'sales' && <SalesHistory />}
        {currentPage === 'closing' && <DailyClosing />}
        {currentPage === 'staff' && <Staff />}
        {currentPage === 'settings' && <Settings />}
        {currentPage === 'customers' && customerLoyaltyEnabled && <Customers />}
      </div>
    </div>
  );
}

// Main App component - handles Electron readiness
function App() {
  const [electronReady, setElectronReady] = useState(false);
  const [healthError, setHealthError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const checkElectron = async () => {
      console.log('[ShopKeeper] Checking electronAPI...');
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
      if (typeof window.electronAPI === 'undefined') {
        console.error('[ShopKeeper] electronAPI not available');
        setHealthError('electronAPI not available - make sure Electron is running');
        setElectronReady(false);
        return;
      }
      
      try {
        console.log('[ShopKeeper] Calling health check...');
        const health = await window.electronAPI.health();
        console.log('[ShopKeeper] Health check result:', health);
        
        if (health && health.success === true) {
          console.log('[ShopKeeper] System ready!');
          setElectronReady(true);
          setHealthError(null);
        } else {
          console.error('[ShopKeeper] Health check failed:', health);
          setHealthError(health?.error || 'Health check failed');
          setElectronReady(false);
          
          if (retryCount < 5) {
            setTimeout(() => setRetryCount(prev => prev + 1), 2000);
          }
        }
      } catch (err) {
        console.error('[ShopKeeper] Health check error:', err);
        setHealthError(err.message);
        setElectronReady(false);
        
        if (retryCount < 5) {
          setTimeout(() => setRetryCount(prev => prev + 1), 2000);
        }
      }
    };
    
    checkElectron();
  }, [retryCount]);

  if (!electronReady && !healthError) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0F172A' }}>
        <div style={{ textAlign: 'center' }}>
          <img 
            src="/icons/512.png" 
            alt="ShopKeeper" 
            style={{ width: '80px', height: '80px', borderRadius: '16px', marginBottom: '1rem' }}
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <div style={{ width: '40px', height: '40px', border: '3px solid #334155', borderTopColor: '#10B981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p style={{ color: '#F8FAFC' }}>Starting ShopKeeper POS...</p>
          <p style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '0.5rem' }}>Attempt {retryCount + 1}/5</p>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (healthError && retryCount >= 5) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', background: '#0F172A', minHeight: '100vh' }}>
        <h1 style={{ color: '#EF4444' }}>⚠️ Connection Error</h1>
        <p style={{ color: '#94A3B8' }}>Cannot connect to backend: {healthError}</p>
        <p style={{ fontSize: '0.875rem', color: '#64748B' }}>Make sure Electron is running and Vite is ready.</p>
        <button 
          onClick={() => window.location.reload()} 
          style={{ marginTop: '1rem', padding: '0.5rem 1rem', background: '#3B82F6', border: 'none', borderRadius: '4px', cursor: 'pointer', color: 'white' }}
        >
          Retry
        </button>
      </div>
    );
  }

  // Electron is ready - render AuthenticatedApp (AuthProvider already in main.jsx)
  return <AuthenticatedApp />;
}

export default App;