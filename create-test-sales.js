const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(process.env.APPDATA, 'POS System', 'data', 'pos.db');
const buffer = fs.readFileSync(dbPath);

initSqlJs().then(SQL => {
  const db = new SQL.Database(buffer);
  
  // Check if products exist
  const products = db.exec('SELECT id, name, stock FROM products LIMIT 1');
  if (products.length === 0 || products[0].values.length === 0) {
    console.log('ERROR: No products found. Please add a product in Inventory first.');
    process.exit(1);
  }
  
  const productId = products[0].values[0][0];
  const productName = products[0].values[0][1];
  let currentStock = products[0].values[0][2];
  
  console.log('Using product:', productName, '(ID:', productId, ') Stock:', currentStock);
  console.log('');
  
  // Create 3 test sales
  for (let i = 0; i < 3; i++) {
    const today = new Date().toISOString().slice(0,10).replace(/-/g,'');
    const receiptNo = today + '-TEST' + (100 + i);
    const now = new Date().toISOString();
    
    // Insert sale
    db.run(
      'INSERT INTO sales (receipt_no, datetime, subtotal, tax_amount, discount_total, total, cash_paid, user_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [receiptNo, now, 1.50, 0.24, 0, 1.74, 2.00, 1, 'completed']
    );
    
    const saleIdResult = db.exec('SELECT last_insert_rowid()');
    const saleId = saleIdResult[0].values[0][0];
    
    // Insert sale item
    db.run(
      'INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, discount_amount, total) VALUES (?, ?, ?, ?, ?, ?)',
      [saleId, productId, 1, 1.50, 0, 1.50]
    );
    
    // Update stock
    db.run('UPDATE products SET stock = stock - 1 WHERE id = ?', [productId]);
    
    // Get after stock
    const afterStockResult = db.exec('SELECT stock FROM products WHERE id = ?', [productId]);
    const afterStock = afterStockResult[0].values[0][0];
    
    // Record inventory transaction
    db.run(
      'INSERT INTO inventory_transactions (product_id, type, quantity, before_stock, after_stock, reason, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [productId, 'sale', -1, currentStock, afterStock, 'Test sale', 1]
    );
    
    currentStock = afterStock;
    console.log('  Created sale:', receiptNo, '- $1.74');
  }
  
  // Verify
  const verify = db.exec('SELECT COUNT(*) as count, SUM(total) as total FROM sales WHERE status = "completed"');
  console.log('');
  console.log('✓ Total sales in database:', verify[0].values[0][0]);
  console.log('✓ Total revenue: $' + verify[0].values[0][1].toFixed(2));
  
  // Save database
  const newBuffer = db.export();
  fs.writeFileSync(dbPath, Buffer.from(newBuffer));
  console.log('');
  console.log('✓ Database saved!');
  console.log('');
  console.log('Next steps:');
  console.log('1. Restart the Electron app');
  console.log('2. Go to Daily Closing');
  console.log('3. Select today\'s date and click Load');
  console.log('4. You should see 3 sales, total $5.22');
});