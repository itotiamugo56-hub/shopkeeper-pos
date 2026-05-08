import React, { useState, useEffect } from 'react';

function CashCountModal({ expectedCash, cashSales, onClose, onConfirm }) {
  const [actualCash, setActualCash] = useState(expectedCash);
  const [difference, setDifference] = useState(0);
  const [discrepancyNote, setDiscrepancyNote] = useState('');
  const [openingCash, setOpeningCash] = useState(0);

  useEffect(() => {
    // Get opening cash from previous closing or default to 0
    const loadOpeningCash = async () => {
      const result = await window.electronAPI.getOpeningCash();
      if (result.success) {
        setOpeningCash(result.openingCash);
      }
    };
    loadOpeningCash();
  }, []);

  useEffect(() => {
    const diff = actualCash - expectedCash;
    setDifference(diff);
  }, [actualCash, expectedCash]);

  const handleConfirm = () => {
    if (difference !== 0 && !discrepancyNote) {
      alert('Please provide a reason for the cash discrepancy');
      return;
    }
    onConfirm({
      opening_cash: openingCash,
      closing_cash: actualCash,
      expected_cash: expectedCash,
      cash_difference: difference,
      discrepancy_note: discrepancyNote || null
    });
  };

  const getDifferenceColor = () => {
    if (difference > 0) return '#10B981';
    if (difference < 0) return '#EF4444';
    return '#94A3B8';
  };

  const getDifferenceText = () => {
    if (difference > 0) return `Surplus: $${difference.toFixed(2)}`;
    if (difference < 0) return `Shortage: $${Math.abs(difference).toFixed(2)}`;
    return 'Perfect match';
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
        width: '500px',
        maxWidth: '90%'
      }}>
        <h2 style={{ marginBottom: '1rem' }}>💰 Cash Count</h2>
        
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>Opening Cash:</span>
            <strong>${openingCash.toFixed(2)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>Cash Sales Today:</span>
            <strong>${cashSales.toFixed(2)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #334155' }}>
            <span>Expected Cash in Drawer:</span>
            <strong style={{ color: '#3B82F6' }}>${expectedCash.toFixed(2)}</strong>
          </div>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
            Actual Cash in Drawer *
          </label>
          <input
            type="number"
            step="0.01"
            value={actualCash}
            onChange={(e) => setActualCash(parseFloat(e.target.value) || 0)}
            autoFocus
            style={{
              width: '100%',
              padding: '0.75rem',
              fontSize: '1.25rem',
              fontWeight: 'bold',
              borderRadius: '8px',
              border: '1px solid #334155',
              background: '#0F172A',
              color: 'white',
              textAlign: 'right'
            }}
          />
        </div>

        <div style={{
          marginBottom: '1rem',
          padding: '1rem',
          background: '#0F172A',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '0.875rem', color: '#94A3B8' }}>Difference</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: getDifferenceColor() }}>
            {getDifferenceText()}
          </div>
        </div>

        {difference !== 0 && (
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>
              Discrepancy Reason *
            </label>
            <textarea
              value={discrepancyNote}
              onChange={(e) => setDiscrepancyNote(e.target.value)}
              placeholder="Explain why cash doesn't match expected amount..."
              rows="3"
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
        )}

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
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
            Cancel
          </button>
          <button
            onClick={handleConfirm}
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
            Confirm & Close Shift
          </button>
        </div>
      </div>
    </div>
  );
}

export default CashCountModal;