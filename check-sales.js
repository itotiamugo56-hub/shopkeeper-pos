const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(process.env.APPDATA, 'POS System', 'data', 'pos.db');
const buffer = fs.readFileSync(dbPath);

initSqlJs().then(SQL => {
  const db = new SQL.Database(buffer);
  const result = db.exec('SELECT COUNT(*) as count, SUM(total) as total FROM sales WHERE status = "completed"');
  console.log('Sales count:', result[0].values[0][0]);
  console.log('Total revenue:', result[0].values[0][1]);
  
  // Also check if products have cost prices
  const products = db.exec('SELECT id, name, cost_price, selling_price FROM products LIMIT 5');
  console.log('\nSample products:');
  for (const row of products[0].values) {
    console.log(`  ${row[1]}: Cost $${row[2]}, Selling $${row[3]}`);
  }
});