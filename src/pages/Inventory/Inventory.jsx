import React, { useState, useEffect } from 'react';

function Inventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showStockModal, setShowStockModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [stockQuantity, setStockQuantity] = useState(0);
  const [stockReason, setStockReason] = useState('');
  
  const currentUserId = 1;

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    const result = await window.electronAPI.getAllProducts();
    if (result.success) {
      setProducts(result.data);
    } else {
      alert('Failed to load products: ' + result.error);
    }
    setLoading(false);
  };

  const handleSaveProduct = async (productData) => {
    let result;
    if (editingProduct) {
      result = await window.electronAPI.updateProduct(editingProduct.id, productData);
    } else {
      result = await window.electronAPI.createProduct(productData);
    }
    
    if (result.success) {
      await loadProducts();
      setShowModal(false);
      setEditingProduct(null);
      alert(editingProduct ? 'Product updated!' : 'Product created!');
    } else {
      alert('Error: ' + result.error);
    }
  };

  const handleAdjustStock = async () => {
    const quantity = parseInt(stockQuantity) - selectedProduct.stock;
    if (quantity === 0) {
      setShowStockModal(false);
      return;
    }
    
    const result = await window.electronAPI.adjustStock(
      selectedProduct.id,
      quantity,
      stockReason || 'Manual adjustment',
      currentUserId
    );
    
    if (result.success) {
      await loadProducts();
      setShowStockModal(false);
      setStockQuantity(0);
      setStockReason('');
      alert(`Stock adjusted: ${result.beforeStock} → ${result.afterStock}`);
    } else {
      alert('Error: ' + result.error);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (window.confirm(`Delete "${product.name}"? This can be undone by reactivating.`)) {
      const result = await window.electronAPI.deleteProduct(product.id, false);
      if (result.success) {
        await loadProducts();
        alert('Product deactivated');
      } else {
        alert('Error: ' + result.error);
      }
    }
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Loading products...</p>
      </div>
    );
  }

  return (
    // MAIN CONTAINER - Fixed height, no overflow on this div
    <div style={{ 
      height: '100vh', 
      display: 'flex', 
      flexDirection: 'column', 
      background: '#0F172A',
      overflow: 'hidden'  // ← Prevents entire page scroll
    }}>
      
      {/* Header Section - Fixed (does NOT scroll) */}
      <div style={{ padding: '2rem 2rem 0 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>📦 Inventory Management</h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              placeholder="🔍 Search by name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                padding: '0.5rem 1rem',
                width: '300px',
                borderRadius: '8px',
                border: '1px solid #334155',
                background: '#1E293B',
                color: '#F8FAFC',
                fontSize: '0.875rem'
              }}
            />
            <button
              onClick={() => {
                setEditingProduct(null);
                setShowModal(true);
              }}
              style={{
                background: '#10B981',
                color: 'white',
                border: 'none',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              + Add Product
            </button>
          </div>
        </div>

        {/* Stats Summary - Fixed (does NOT scroll) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.875rem', color: '#94A3B8' }}>Total Products</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{products.length}</div>
          </div>
          <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.875rem', color: '#94A3B8' }}>Low Stock Items</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#EF4444' }}>
              {products.filter(p => p.stock <= p.low_stock_threshold).length}
            </div>
          </div>
          <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.875rem', color: '#94A3B8' }}>Total Stock Value</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
              ${products.reduce((sum, p) => sum + (p.stock * p.cost_price), 0).toFixed(2)}
            </div>
          </div>
          <div style={{ background: '#1E293B', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.875rem', color: '#94A3B8' }}>Categories</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
              {[...new Set(products.map(p => p.category))].length}
            </div>
          </div>
        </div>
      </div>

      {/* Products Table Container - SCROLLABLE (independent scroll) */}
      <div style={{ 
        flex: 1,                    // Takes remaining space
        overflow: 'auto',           // Enables scrolling
        margin: '0 2rem 2rem 2rem', // Consistent padding
        background: '#1E293B',
        borderRadius: '8px'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
          <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
            <tr style={{ background: '#334155', textAlign: 'left' }}>
              <th style={{ padding: '0.75rem' }}>Code</th>
              <th>Name</th>
              <th>Category</th>
              <th>Stock</th>
              <th>Selling Price</th>
              <th>Cost Price</th>
              <th>Actions</th>
             </tr>
          </thead>
          <tbody>
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                  No products found
                </td>
              </tr>
            ) : (
              filteredProducts.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid #334155' }}>
                  <td style={{ padding: '0.75rem', fontFamily: 'monospace' }}>{p.code}</td>
                  <td style={{ padding: '0.75rem', fontWeight: '500' }}>{p.name}</td>
                  <td style={{ padding: '0.75rem' }}>{p.category}</td>
                  <td style={{ padding: '0.75rem', color: p.stock <= p.low_stock_threshold ? '#EF4444' : '#10B981', fontWeight: 'bold' }}>
                    {p.stock}
                    {p.stock <= p.low_stock_threshold && <span style={{ fontSize: '0.75rem', marginLeft: '0.5rem' }}>⚠️ Low</span>}
                  </td>
                  <td style={{ padding: '0.75rem' }}>${p.selling_price.toFixed(2)}</td>
                  <td style={{ padding: '0.75rem', color: '#94A3B8' }}>${p.cost_price.toFixed(2)}</td>
                  <td style={{ padding: '0.75rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => {
                          setEditingProduct(p);
                          setShowModal(true);
                        }}
                        style={{
                          background: '#3B82F6',
                          color: 'white',
                          border: 'none',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.75rem'
                        }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          setSelectedProduct(p);
                          setStockQuantity(p.stock);
                          setStockReason('');
                          setShowStockModal(true);
                        }}
                        style={{
                          background: '#F59E0B',
                          color: 'white',
                          border: 'none',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.75rem'
                        }}
                      >
                        Adjust Stock
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p)}
                        style={{
                          background: '#EF4444',
                          color: 'white',
                          border: 'none',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.75rem'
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

      {/* Modals (unchanged) */}
      {showModal && (
        <ProductFormModal
          product={editingProduct}
          onSave={handleSaveProduct}
          onClose={() => {
            setShowModal(false);
            setEditingProduct(null);
          }}
        />
      )}

      {showStockModal && selectedProduct && (
        <StockModal
          product={selectedProduct}
          quantity={stockQuantity}
          setQuantity={setStockQuantity}
          reason={stockReason}
          setReason={setStockReason}
          onSave={handleAdjustStock}
          onClose={() => {
            setShowStockModal(false);
            setSelectedProduct(null);
          }}
        />
      )}
    </div>
  );
}

// Product Form Modal Component (unchanged)
function ProductFormModal({ product, onSave, onClose }) {
  const [formData, setFormData] = useState({
    code: product?.code || '',
    name: product?.name || '',
    category: product?.category || 'General',
    cost_price: product?.cost_price || 0,
    selling_price: product?.selling_price || 0,
    stock: product?.stock || 0,
    low_stock_threshold: product?.low_stock_threshold || 5
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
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
        <h2 style={{ marginBottom: '1rem' }}>{product ? 'Edit Product' : 'Add Product'}</h2>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>Code *</label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              required
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
            />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
            />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>Category</label>
            <input
              type="text"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>Cost Price</label>
              <input
                type="number"
                step="0.01"
                value={formData.cost_price}
                onChange={(e) => setFormData({ ...formData, cost_price: parseFloat(e.target.value) })}
                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>Selling Price *</label>
              <input
                type="number"
                step="0.01"
                value={formData.selling_price}
                onChange={(e) => setFormData({ ...formData, selling_price: parseFloat(e.target.value) })}
                required
                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
              />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>Initial Stock</label>
              <input
                type="number"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) })}
                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>Low Stock Alert</label>
              <input
                type="number"
                value={formData.low_stock_threshold}
                onChange={(e) => setFormData({ ...formData, low_stock_threshold: parseInt(e.target.value) })}
                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
              />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} style={{ padding: '0.5rem 1rem', background: '#475569', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
            <button type="submit" style={{ padding: '0.5rem 1rem', background: '#10B981', border: 'none', borderRadius: '4px', cursor: 'pointer', color: 'white', fontWeight: 'bold' }}>Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Stock Adjustment Modal Component (unchanged)
function StockModal({ product, quantity, setQuantity, reason, setReason, onSave, onClose }) {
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
        width: '400px',
        maxWidth: '90%'
      }}>
        <h2 style={{ marginBottom: '1rem' }}>Adjust Stock: {product.name}</h2>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>Current Stock: <strong>{product.stock}</strong></label>
        </div>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>New Stock Quantity *</label>
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(parseInt(e.target.value))}
            style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white', fontSize: '1.25rem', fontWeight: 'bold' }}
          />
        </div>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>Reason *</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white' }}
          >
            <option value="">Select reason...</option>
            <option value="Restock from supplier">Restock from supplier</option>
            <option value="Physical count correction">Physical count correction</option>
            <option value="Spoilage / Damage">Spoilage / Damage</option>
            <option value="Theft / Loss">Theft / Loss</option>
            <option value="Return from customer">Return from customer</option>
            <option value="Manual adjustment">Manual adjustment</option>
          </select>
        </div>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#94A3B8' }}>Additional Notes</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional details..."
            style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #334155', background: '#0F172A', color: 'white', minHeight: '80px' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '0.5rem 1rem', background: '#475569', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
          <button onClick={onSave} style={{ padding: '0.5rem 1rem', background: '#F59E0B', border: 'none', borderRadius: '4px', cursor: 'pointer', color: 'white', fontWeight: 'bold' }}>Apply Adjustment</button>
        </div>
      </div>
    </div>
  );
}

export default Inventory;