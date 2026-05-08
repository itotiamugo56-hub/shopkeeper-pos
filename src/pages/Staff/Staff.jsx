import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import UserModal from './UserModal';
import SessionHistory from './SessionHistory';

function Staff() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI.users.getAll();
      if (result.success) {
        setUsers(result.data);
      } else {
        console.error('Failed to load users:', result.error);
      }
    } catch (error) {
      console.error('Load users error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleSaveUser = async (userData) => {
    let result;
    if (editingUser) {
      result = await window.electronAPI.users.update(editingUser.id, userData);
    } else {
      result = await window.electronAPI.users.create(userData);
    }

    if (result.success) {
      await loadUsers();
      setShowUserModal(false);
      setEditingUser(null);
      alert(editingUser ? 'User updated!' : 'User created!');
    } else {
      alert(`Error: ${result.error}`);
    }
  };

  const handleResetPassword = async (userId, username) => {
    const newPassword = prompt(`Reset password for ${username}?\n\nEnter new password (min 6 characters):`);
    if (!newPassword || newPassword.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }

    const result = await window.electronAPI.users.resetPassword(userId, newPassword);
    if (result.success) {
      alert('Password reset successfully!');
    } else {
      alert(`Error: ${result.error}`);
    }
  };

  const handleToggleActive = async (userId, currentStatus) => {
    const action = currentStatus ? 'deactivate' : 'activate';
    if (window.confirm(`Are you sure you want to ${action} this user?`)) {
      const result = await window.electronAPI.users.toggleActive(userId, !currentStatus);
      if (result.success) {
        await loadUsers();
        alert(`User ${action}d successfully`);
      } else {
        alert(`Error: ${result.error}`);
      }
    }
  };

  const handleDeleteUser = async (userId, username) => {
    if (userId === user.id) {
      alert('You cannot delete your own account');
      return;
    }
    if (window.confirm(`Delete user "${username}"? This action cannot be undone.`)) {
      const result = await window.electronAPI.users.deleteUser(userId);
      if (result.success) {
        await loadUsers();
        alert('User deleted');
      } else {
        alert(`Error: ${result.error}`);
      }
    }
  };

  const handleViewSessions = (userId) => {
    setSelectedUserId(userId);
    setShowSessionModal(true);
  };

  const filteredUsers = users.filter(u =>
    u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.full_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleBadge = (role) => {
    if (role === 'admin') {
      return <span style={{ background: '#EF4444', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold' }}>ADMIN</span>;
    }
    return <span style={{ background: '#3B82F6', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold' }}>CASHIER</span>;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '2rem' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #334155', borderTopColor: '#10B981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p>Loading staff...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', height: '100vh', overflow: 'auto', background: '#0F172A' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>👥 Staff Management</h1>
        <p style={{ color: '#94A3B8', fontSize: '0.875rem' }}>Manage user accounts, roles, and permissions</p>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Total Staff</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{users.length}</div>
        </div>
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Active</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10B981' }}>{users.filter(u => u.is_active).length}</div>
        </div>
        <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Admins</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#EF4444' }}>{users.filter(u => u.role === 'admin').length}</div>
        </div>
      </div>

      {/* Actions Bar */}
      <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <input
              type="text"
              placeholder="🔍 Search by username or name..."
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
              setEditingUser(null);
              setShowUserModal(true);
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
            + Add Staff
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div style={{ background: '#1E293B', borderRadius: '8px', overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#334155', textAlign: 'left' }}>
              <th style={{ padding: '0.75rem' }}>Username</th>
              <th>Full Name</th>
              <th>Role</th>
              <th>Status</th>
              <th>Created</th>
              <th>Last Login</th>
              <th style={{ textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                  No users found
                </td>
              </tr>
            ) : (
              filteredUsers.map(u => (
                <tr key={u.id} style={{ borderBottom: '1px solid #334155' }}>
                  <td style={{ padding: '0.75rem', fontFamily: 'monospace' }}>{u.username}</td>
                  <td style={{ padding: '0.75rem' }}>{u.full_name}</td>
                  <td style={{ padding: '0.75rem' }}>{getRoleBadge(u.role)}</td>
                  <td style={{ padding: '0.75rem' }}>
                    <span style={{
                      background: u.is_active ? '#10B98120' : '#EF444420',
                      color: u.is_active ? '#10B981' : '#EF4444',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '0.7rem'
                    }}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem', fontSize: '0.75rem', color: '#94A3B8' }}>
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '0.75rem', fontSize: '0.75rem', color: '#94A3B8' }}>
                    {u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}
                  </td>
                  <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => {
                          setEditingUser(u);
                          setShowUserModal(true);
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
                        onClick={() => handleResetPassword(u.id, u.username)}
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
                        Reset PW
                      </button>
                      <button
                        onClick={() => handleViewSessions(u.id)}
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
                        Sessions
                      </button>
                      <button
                        onClick={() => handleToggleActive(u.id, u.is_active)}
                        style={{
                          background: u.is_active ? '#EF4444' : '#10B981',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '4px 8px',
                          cursor: 'pointer',
                          color: 'white',
                          fontSize: '0.7rem'
                        }}
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                      {u.id !== user.id && (
                        <button
                          onClick={() => handleDeleteUser(u.id, u.username)}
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
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* User Modal */}
      {showUserModal && (
        <UserModal
          user={editingUser}
          onSave={handleSaveUser}
          onClose={() => {
            setShowUserModal(false);
            setEditingUser(null);
          }}
        />
      )}

      {/* Session History Modal */}
      {showSessionModal && selectedUserId && (
        <SessionHistory
          userId={selectedUserId}
          users={users}
          onClose={() => {
            setShowSessionModal(false);
            setSelectedUserId(null);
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

export default Staff;