import React, { useState, useEffect } from 'react';

function SessionHistory({ userId, users, onClose }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const user = users.find(u => u.id === userId);

  useEffect(() => {
    const loadSessions = async () => {
      setLoading(true);
      try {
        const result = await window.electronAPI.users.getSessions(userId);
        if (result.success) {
          setSessions(result.data);
        }
      } catch (error) {
        console.error('Load sessions error:', error);
      } finally {
        setLoading(false);
      }
    };
    loadSessions();
  }, [userId]);

  const formatDuration = (loginTime, logoutTime) => {
    if (!logoutTime) return 'Currently logged in';
    const start = new Date(loginTime);
    const end = new Date(logoutTime);
    const diffMinutes = Math.round((end - start) / 60000);
    if (diffMinutes < 60) return `${diffMinutes} minutes`;
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return `${hours}h ${minutes}m`;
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
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Session History</h2>
            <p style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{user?.full_name} (@{user?.username})</p>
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

        {/* Content */}
        <div style={{ padding: '1rem', overflow: 'auto', flex: 1 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>Loading sessions...</div>
          ) : sessions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>No login sessions recorded</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #334155', textAlign: 'left' }}>
                  <th style={{ padding: '0.5rem' }}>Login Time</th>
                  <th style={{ padding: '0.5rem' }}>Logout Time</th>
                  <th style={{ padding: '0.5rem' }}>Duration</th>
                  <th style={{ padding: '0.5rem' }}>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((session, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #334155' }}>
                    <td style={{ padding: '0.5rem', fontSize: '0.875rem' }}>
                      {new Date(session.login_time).toLocaleString()}
                    </td>
                    <td style={{ padding: '0.5rem', fontSize: '0.875rem' }}>
                      {session.logout_time ? new Date(session.logout_time).toLocaleString() : '-'}
                    </td>
                    <td style={{ padding: '0.5rem', fontSize: '0.875rem' }}>
                      {formatDuration(session.login_time, session.logout_time)}
                    </td>
                    <td style={{ padding: '0.5rem', fontSize: '0.875rem', fontFamily: 'monospace' }}>
                      {session.ip_address || 'localhost'}
                    </td>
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

export default SessionHistory;