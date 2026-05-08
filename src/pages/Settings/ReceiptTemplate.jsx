import React, { useState } from 'react';

function ReceiptTemplate({ settings, onSave, saving }) {
  const [header, setHeader] = useState(settings.receipt_header || 'YOUR STORE NAME\n================');
  const [footer, setFooter] = useState(settings.receipt_footer || 'Thank you for shopping!\nHave a great day!');
  const [preview, setPreview] = useState(false);

  const handleSave = () => {
    onSave('receipt_header', header);
    onSave('receipt_footer', footer);
  };

  const generatePreview = () => {
    const separator = '================================';
    const sampleItems = [
      { name: 'Coca-Cola 500ml', qty: 2, price: 1.50, total: 3.00 },
      { name: 'Water 1L', qty: 1, price: 0.80, total: 0.80 }
    ];
    
    let previewText = header + '\n\n';
    previewText += separator + '\n';
    previewText += 'Receipt #: SAMPLE-001\n';
    previewText += `Date: ${new Date().toLocaleString()}\n`;
    previewText += separator + '\n';
    previewText += 'Item                 Qty Price Total\n';
    previewText += separator + '\n';
    
    for (const item of sampleItems) {
      previewText += `${item.name.substring(0, 20)}${' '.repeat(3)}${item.qty}${' '.repeat(3)}${item.price.toFixed(2)}${' '.repeat(3)}${item.total.toFixed(2)}\n`;
    }
    
    previewText += separator + '\n';
    previewText += `Subtotal:${' '.repeat(30)}$${(3.80).toFixed(2)}\n`;
    previewText += `Tax (16%):${' '.repeat(29)}$${(0.61).toFixed(2)}\n`;
    previewText += separator + '\n';
    previewText += `TOTAL:${' '.repeat(33)}$${(4.41).toFixed(2)}\n`;
    previewText += separator + '\n';
    previewText += footer + '\n';
    previewText += '\n\n\n';
    
    return previewText;
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Editor */}
        <div>
          <div style={{ background: '#1E293B', padding: '1.5rem', borderRadius: '8px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Receipt Header</h3>
            <textarea
              value={header}
              onChange={(e) => setHeader(e.target.value)}
              rows="4"
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '4px',
                border: '1px solid #334155',
                background: '#0F172A',
                color: 'white',
                fontFamily: 'monospace',
                fontSize: '0.875rem'
              }}
            />
            <p style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '0.25rem' }}>
              Use \n for line breaks. This appears at the top of every receipt.
            </p>

            <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem', marginTop: '1.5rem' }}>Receipt Footer</h3>
            <textarea
              value={footer}
              onChange={(e) => setFooter(e.target.value)}
              rows="4"
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '4px',
                border: '1px solid #334155',
                background: '#0F172A',
                color: 'white',
                fontFamily: 'monospace',
                fontSize: '0.875rem'
              }}
            />
            <p style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '0.25rem' }}>
              This appears at the bottom of every receipt.
            </p>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button
                onClick={() => setPreview(!preview)}
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  background: '#3B82F6',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  color: 'white'
                }}
              >
                {preview ? 'Hide Preview' : 'Show Preview'}
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  background: '#10B981',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: saving ? 'not-allowed' : 'pointer',
                  color: 'white',
                  fontWeight: 'bold',
                  opacity: saving ? 0.6 : 1
                }}
              >
                {saving ? 'Saving...' : 'Save Template'}
              </button>
            </div>
          </div>
        </div>

        {/* Preview */}
        {preview && (
          <div>
            <div style={{ background: '#1E293B', padding: '1.5rem', borderRadius: '8px' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 'bold', marginBottom: '1rem' }}>Preview</h3>
              <div style={{
                background: 'white',
                color: 'black',
                padding: '1rem',
                borderRadius: '4px',
                fontFamily: 'monospace',
                fontSize: '12px',
                whiteSpace: 'pre-wrap',
                maxHeight: '500px',
                overflow: 'auto'
              }}>
                {generatePreview()}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReceiptTemplate;