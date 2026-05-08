// In-memory search index for sub-10ms performance
let productIndex = null;
let productsCache = [];

export async function buildProductIndex() {
  const result = await window.electronAPI.getAllProducts();
  if (result.success) {
    productsCache = result.data;
    
    // Simple substring search (no external dependency)
    // For MVP, this is faster than loading fuse.js
    productIndex = productsCache;
    return true;
  }
  return false;
}

export function searchProducts(query, limit = 20) {
  if (!query || query.trim() === '') {
    return productsCache.slice(0, limit);
  }
  
  const lowerQuery = query.toLowerCase();
  
  // Score-based search: exact match > starts with > contains
  const scored = productsCache.map(product => {
    let score = 0;
    const nameLower = product.name.toLowerCase();
    const codeLower = product.code.toLowerCase();
    
    if (codeLower === lowerQuery) score = 100;
    else if (nameLower === lowerQuery) score = 90;
    else if (codeLower.startsWith(lowerQuery)) score = 80;
    else if (nameLower.startsWith(lowerQuery)) score = 70;
    else if (codeLower.includes(lowerQuery)) score = 50;
    else if (nameLower.includes(lowerQuery)) score = 40;
    else score = 0;
    
    return { product, score };
  });
  
  const filtered = scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(s => s.product);
  
  return filtered;
}

export function getProductByCode(code) {
  return productsCache.find(p => p.code === code);
}

export function refreshProductCache() {
  return buildProductIndex();
}