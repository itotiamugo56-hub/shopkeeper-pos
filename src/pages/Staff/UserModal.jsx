import React, { useState } from 'react';

function UserModal({ user, onSave, onClose }) {
  const [formData, setFormData] = useState({
    username: user?.username || '',
    full_name: user?.full_name || '',
    role: user?.role || 'cashier',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    }
    if (!formData.full_name.trim()) {
      newErrors.full_name = 'Full name is required';
    }
    if (!user && !formData.password) {
      newErrors.password = 'Password is required for new users';
    }
    if (formData.password && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const submitData = {
      username: formData.username,
      full_name: formData.full_name,
      role: formData.role
    };

    if (formData.password) {
      submitData.password = formData.password;
    }

    onSave(submitData);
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
        padding: '2rem',
        borderRadius: '12px',
        width: '450px',
        maxWidth: '90%'
      }}>
        <h2 style={{ marginBottom: '1rem' }}>{user ? 'Edit User' : 'Add New Staff'}</h2>
        
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
              Username *
            </label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '4px',
                border: `1px solid ${errors.username ? '#EF4444' : '#334155'}`,
                background: '#0F172A',
                color: 'white'
              }}
            />
            {errors.username && <div style={{ fontSize: '0.7rem', color: '#EF4444', marginTop: '0.25rem' }}>{errors.username}</div>}
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
              Full Name *
            </label>
            <input
              type="text"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '4px',
                border: `1px solid ${errors.full_name ? '#EF4444' : '#334155'}`,
                background: '#0F172A',
                color: 'white'
              }}
            />
            {errors.full_name && <div style={{ fontSize: '0.7rem', color: '#EF4444', marginTop: '0.25rem' }}>{errors.full_name}</div>}
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
              Role *
            </label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '4px',
                border: '1px solid #334155',
                background: '#0F172A',
                color: 'white'
              }}
            >
              <option value="cashier">Cashier</option>
              <option value="admin">Administrator</option>
            </select>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
              Password {!user && '*'}
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder={user ? 'Leave blank to keep current' : 'Minimum 6 characters'}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '4px',
                border: `1px solid ${errors.password ? '#EF4444' : '#334155'}`,
                background: '#0F172A',
                color: 'white'
              }}
            />
            {errors.password && <div style={{ fontSize: '0.7rem', color: '#EF4444', marginTop: '0.25rem' }}>{errors.password}</div>}
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
              Confirm Password
            </label>
            <input
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '4px',
                border: `1px solid ${errors.confirmPassword ? '#EF4444' : '#334155'}`,
                background: '#0F172A',
                color: 'white'
              }}
            />
            {errors.confirmPassword && <div style={{ fontSize: '0.7rem', color: '#EF4444', marginTop: '0.25rem' }}>{errors.confirmPassword}</div>}
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button
              type="button"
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
              Cancel
            </button>
            <button
              type="submit"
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
              {user ? 'Update User' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default UserModal;