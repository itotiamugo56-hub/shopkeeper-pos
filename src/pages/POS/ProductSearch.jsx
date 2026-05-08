import React, { useState, useEffect, useRef, useCallback } from 'react';

function ProductSearch({ onAddProduct, disabled = false }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  
  // Barcode scanner support - reads raw input
  const barcodeBuffer = useRef('');
  const barcodeTimeout = useRef(null);

  const performSearch = useCallback(async (searchQuery) => {
    if (!searchQuery || searchQuery.trim() === '') {
      setResults([]);
      return;
    }
    
    setIsLoading(true);
    
    try {
      // Use the search utility
      const { searchProducts } = await import('../../utils/productSearch.js');
      const searchResults = searchProducts(searchQuery, 20);
      setResults(searchResults);
      setSelectedIndex(-1);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    if (disabled) return;
    
    const timer = setTimeout(() => {
      if (query) {
        performSearch(query);
      } else {
        setResults([]);
      }
    }, 150);
    
    return () => clearTimeout(timer);
  }, [query, performSearch, disabled]);

  // Handle barcode scanner input (simulates keyboard typing)
  useEffect(() => {
    if (disabled) return;
    
    const handleKeyPress = (e) => {
      // Ignore if typing in a modifier or if input is focused (user typing manually)
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      
      // Don't capture if focused on the search input (user is typing manually)
      if (document.activeElement === inputRef.current) return;
      
      // Enter key - try to add product by code
      if (e.key === 'Enter' && barcodeBuffer.current.length > 0) {
        e.preventDefault();
        const code = barcodeBuffer.current;
        barcodeBuffer.current = '';
        
        // Lookup product by code
        import('../../utils/productSearch.js').then(({ getProductByCode }) => {
          const product = getProductByCode(code);
          if (product && !disabled) {
            onAddProduct(product);
            setQuery('');
            setResults([]);
          }
        });
        return;
      }
      
      // Accumulate characters for barcode
      if (e.key.length === 1 && !e.ctrlKey && !e.altKey) {
        barcodeBuffer.current += e.key;
        
        // Clear buffer after 50ms of inactivity
        if (barcodeTimeout.current) clearTimeout(barcodeTimeout.current);
        barcodeTimeout.current = setTimeout(() => {
          barcodeBuffer.current = '';
        }, 50);
      }
    };
    
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [onAddProduct, disabled]);

  // Keyboard navigation for search results
  useEffect(() => {
    if (disabled || results.length === 0) return;
    
    const handleKeyNav = (e) => {
      if (results.length === 0) return;
      
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
        // Scroll into view
        const selectedEl = resultsRef.current?.children[selectedIndex + 1];
        selectedEl?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, -1));
        const selectedEl = resultsRef.current?.children[selectedIndex - 1];
        selectedEl?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && selectedIndex >= 0) {
        e.preventDefault();
        if (!disabled) {
          onAddProduct(results[selectedIndex]);
          setQuery('');
          setResults([]);
          setSelectedIndex(-1);
          // Refocus input
          inputRef.current?.focus();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyNav);
    return () => window.removeEventListener('keydown', handleKeyNav);
  }, [results, selectedIndex, onAddProduct, disabled]);

  // Focus input on mount
  useEffect(() => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  }, [disabled]);

  return (
    <div style={{ padding: '1rem', background: '#1E293B', borderRadius: '8px', marginBottom: '1rem' }}>
      <div style={{ position: 'relative' }}>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={disabled ? "Processing sale..." : "🔍 Search by name or scan barcode..."}
          disabled={disabled}
          autoFocus={!disabled}
          style={{
            width: '100%',
            padding: '1rem',
            fontSize: '1rem',
            borderRadius: '8px',
            border: disabled ? '2px solid #475569' : '2px solid #334155',
            background: disabled ? '#1E293B' : '#0F172A',
            color: disabled ? '#94A3B8' : '#F8FAFC',
            outline: 'none',
            cursor: disabled ? 'not-allowed' : 'text',
            opacity: disabled ? 0.7 : 1
          }}
        />
        
        {/* Search Results Dropdown */}
        {!disabled && results.length > 0 && (
          <div
            ref={resultsRef}
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              background: '#1E293B',
              border: '1px solid #334155',
              borderRadius: '8px',
              marginTop: '4px',
              maxHeight: '400px',
              overflowY: 'auto',
              zIndex: 1000
            }}
          >
            {results.map((product, idx) => (
              <div
                key={product.id}
                onClick={() => {
                  if (!disabled) {
                    onAddProduct(product);
                    setQuery('');
                    setResults([]);
                    inputRef.current?.focus();
                  }
                }}
                style={{
                  padding: '0.75rem',
                  borderBottom: '1px solid #334155',
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  background: selectedIndex === idx ? '#334155' : 'transparent',
                  transition: 'background 0.1s',
                  opacity: disabled ? 0.5 : 1
                }}
                onMouseEnter={() => !disabled && setSelectedIndex(idx)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontWeight: 'bold' }}>{product.name}</span>
                    <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: '#94A3B8' }}>
                      {product.code}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontWeight: 'bold', color: '#10B981' }}>
                      ${product.selling_price.toFixed(2)}
                    </span>
                    <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: '#94A3B8' }}>
                      Stock: {product.stock}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {isLoading && !disabled && (
        <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#94A3B8', textAlign: 'center' }}>
          Searching...
        </div>
      )}
    </div>
  );
}

export default ProductSearch;