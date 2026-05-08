import React, { useState } from 'react';

function BackupRestore() {
  const [backupStatus, setBackupStatus] = useState(null);
  const [restoreStatus, setRestoreStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleBackup = async () => {
    setLoading(true);
    setBackupStatus(null);
    try {
      const result = await window.electronAPI.backup.create();
      if (result.success) {
        setBackupStatus({ type: 'success', text: `Backup created: ${result.filename}` });
      } else {
        setBackupStatus({ type: 'error', text: result.error });
      }
    } catch (error) {
      setBackupStatus({ type: 'error', text: 'Backup failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.db';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      if (window.confirm('WARNING: Restoring will overwrite current data. This cannot be undone. Continue?')) {
        setLoading(true);
        setRestoreStatus(null);
        try {
          const reader = new FileReader();
          reader.onload = async (event) => {
            const buffer = event.target.result;
            const result = await window.electronAPI.backup.restore(buffer);
            if (result.success) {
              setRestoreStatus({ type: 'success', text: 'Database restored successfully. Please restart the application.' });
            } else {
              setRestoreStatus({ type: 'error', text: result.error });
            }
            setLoading(false);
          };
          reader.readAsArrayBuffer(file);
        } catch (error) {
          setRestoreStatus({ type: 'error', text: 'Restore failed' });
          setLoading(false);
        }
      }
    };
    input.click();
  };

  return (
    <div style={{ maxWidth: '600px' }}>
      <div style={{ background: '#1E293B', padding: '1.5rem', borderRadius: '8px', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Database Backup</h3>
        <p style={{ fontSize: '0.875rem', color: '#94A3B8', marginBottom: '1rem' }}>
          Create a backup of your entire database including products, sales, users, and all settings.
        </p>
        <button
          onClick={handleBackup}
          disabled={loading}
          style={{
            padding: '0.5rem 1rem',
            background: '#3B82F6',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            color: 'white',
            opacity: loading ? 0.6 : 1
          }}
        >
          {loading ? 'Creating backup...' : '📥 Create Backup'}
        </button>
        {backupStatus && (
          <div style={{
            marginTop: '1rem',
            padding: '0.75rem',
            borderRadius: '4px',
            background: backupStatus.type === 'success' ? '#10B98120' : '#EF444420',
            color: backupStatus.type === 'success' ? '#10B981' : '#EF4444'
          }}>
            {backupStatus.text}
          </div>
        )}
      </div>

      <div style={{ background: '#1E293B', padding: '1.5rem', borderRadius: '8px' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Database Restore</h3>
        <p style={{ fontSize: '0.875rem', color: '#94A3B8', marginBottom: '1rem' }}>
          Restore from a previously created backup file. This will overwrite all current data.
        </p>
        <div style={{ background: '#EF444420', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem' }}>
          <span style={{ color: '#EF4444', fontSize: '0.75rem' }}>⚠️ Warning: This will replace all existing data</span>
        </div>
        <button
          onClick={handleRestore}
          disabled={loading}
          style={{
            padding: '0.5rem 1rem',
            background: '#F59E0B',
            border: 'none',
            borderRadius: '4px',
            cursor: loading ? 'not-allowed' : 'pointer',
            color: 'white',
            opacity: loading ? 0.6 : 1
          }}
        >
          {loading ? 'Restoring...' : '📤 Restore from Backup'}
        </button>
        {restoreStatus && (
          <div style={{
            marginTop: '1rem',
            padding: '0.75rem',
            borderRadius: '4px',
            background: restoreStatus.type === 'success' ? '#10B98120' : '#EF444420',
            color: restoreStatus.type === 'success' ? '#10B981' : '#EF4444'
          }}>
            {restoreStatus.text}
          </div>
        )}
      </div>
    </div>
  );
}

export default BackupRestore;