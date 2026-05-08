const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { getDB, initializeDatabase, closeDatabase } = require('./database/db.js');
const bcrypt = require('bcryptjs');
const { printReceipt } = require('./printer/thermal.js');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    backgroundColor: '#0F172A',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    },
    show: false,
    frame: true,
    titleBarStyle: 'default'
  });

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  const startUrl = isDev
    ? 'http://localhost:5173'
    : `file://${path.join(__dirname, '../build/index.html')}`;

  mainWindow.loadURL(startUrl);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    if (isDev) {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ============================================================
// HEALTH & SYSTEM
// ============================================================

ipcMain.handle('system:health', async () => {
  try {
    const db = await getDB();
    db.exec('SELECT 1');
    return { success: true, status: 'healthy', timestamp: Date.now() };
  } catch (error) {
    return { success: false, status: 'unhealthy', error: error.message };
  }
});

// ============================================================
// GENERIC DATABASE QUERIES
// ============================================================

ipcMain.handle('db:query', async (event, { sql, params = [] }) => {
  try {
    const db = await getDB();
    const sqlLower = sql.trim().toLowerCase();
    
    if (sqlLower.startsWith('select')) {
      const result = db.exec(sql, params);
      if (result.length > 0 && result[0].columns) {
        const columns = result[0].columns;
        const rows = result[0].values.map(row => {
          const obj = {};
          columns.forEach((col, idx) => {
            obj[col] = row[idx];
          });
          return obj;
        });
        return { success: true, data: rows };
      }
      return { success: true, data: [] };
    } else {
      const result = db.run(sql, params);
      let lastID = null;
      if (sqlLower.startsWith('insert')) {
        const lastIdResult = db.exec('SELECT last_insert_rowid()');
        if (lastIdResult.length > 0 && lastIdResult[0].values.length > 0) {
          lastID = lastIdResult[0].values[0][0];
        }
      }
      return { 
        success: true, 
        lastID: lastID,
        changes: result.changes
      };
    }
  } catch (error) {
    console.error('[DB Error]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:transaction', async (event, { operations }) => {
  const db = await getDB();
  
  try {
    db.run('BEGIN TRANSACTION');
    const results = [];
    
    for (const op of operations) {
      const result = db.run(op.sql, op.params);
      let lastID = null;
      if (op.sql.trim().toLowerCase().startsWith('insert')) {
        const lastIdResult = db.exec('SELECT last_insert_rowid()');
        if (lastIdResult.length > 0 && lastIdResult[0].values.length > 0) {
          lastID = lastIdResult[0].values[0][0];
        }
      }
      results.push({ lastID, changes: result.changes });
    }
    
    db.run('COMMIT');
    return { success: true, data: results };
  } catch (error) {
    db.run('ROLLBACK');
    console.error('[Transaction Error]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// AUTHENTICATION
// ============================================================

ipcMain.handle('auth:login', async (event, { username, password }) => {
  try {
    const db = await getDB();
    const result = db.exec(
      'SELECT id, username, password_hash, role, full_name FROM users WHERE username = ? AND is_active = 1',
      [username]
    );
    
    if (!result.length || result[0].values.length === 0) {
      return { success: false, error: 'Invalid credentials' };
    }
    
    const userRow = result[0].values[0];
    const user = {
      id: userRow[0],
      username: userRow[1],
      password_hash: userRow[2],
      role: userRow[3],
      full_name: userRow[4]
    };
    
    const isValid = bcrypt.compareSync(password, user.password_hash);
    if (!isValid) {
      return { success: false, error: 'Invalid credentials' };
    }
    
    // Log session
    db.run('INSERT INTO user_sessions (user_id, ip_address) VALUES (?, ?)', [user.id, 'localhost']);
    
    return { 
      success: true, 
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        full_name: user.full_name
      }
    };
  } catch (error) {
    console.error('[Auth Error]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// PRODUCT CRUD OPERATIONS
// ============================================================

ipcMain.handle('products:getAll', async () => {
  try {
    const db = await getDB();
    const result = db.exec(`
      SELECT 
        id, code, name, category, 
        cost_price, selling_price, 
        stock, low_stock_threshold, is_active,
        updated_at
      FROM products 
      WHERE is_active = 1 
      ORDER BY name
    `);
    
    if (result.length === 0) {
      return { success: true, data: [] };
    }
    
    const columns = result[0].columns;
    const products = result[0].values.map(row => {
      const obj = {};
      columns.forEach((col, idx) => {
        obj[col] = row[idx];
      });
      return obj;
    });
    
    return { success: true, data: products };
  } catch (error) {
    console.error('[Products:GetAll]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('products:getLowStock', async () => {
  try {
    const db = await getDB();
    const result = db.exec(`
      SELECT id, code, name, stock, low_stock_threshold
      FROM products 
      WHERE stock <= low_stock_threshold AND is_active = 1
      ORDER BY stock ASC
    `);
    
    if (result.length === 0) {
      return { success: true, data: [] };
    }
    
    const columns = result[0].columns;
    const products = result[0].values.map(row => {
      const obj = {};
      columns.forEach((col, idx) => {
        obj[col] = row[idx];
      });
      return obj;
    });
    
    return { success: true, data: products };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('products:create', async (event, product) => {
  try {
    const db = await getDB();
    db.run(`
      INSERT INTO products (
        code, name, category, cost_price, selling_price, 
        stock, low_stock_threshold, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      product.code, 
      product.name, 
      product.category || 'General',
      product.cost_price || 0,
      product.selling_price,
      product.stock || 0,
      product.low_stock_threshold || 5,
      product.is_active !== false ? 1 : 0
    ]);
    
    const lastIdResult = db.exec('SELECT last_insert_rowid()');
    const id = lastIdResult[0].values[0][0];
    
    return { success: true, id: id };
  } catch (error) {
    console.error('[Products:Create]', error);
    if (error.message.includes('UNIQUE')) {
      return { success: false, error: 'Product code already exists' };
    }
    return { success: false, error: error.message };
  }
});

ipcMain.handle('products:update', async (event, { id, ...updates }) => {
  try {
    const db = await getDB();
    const fields = [];
    const values = [];
    
    if (updates.code !== undefined) { fields.push('code = ?'); values.push(updates.code); }
    if (updates.name !== undefined) { fields.push('name = ?'); values.push(updates.name); }
    if (updates.category !== undefined) { fields.push('category = ?'); values.push(updates.category); }
    if (updates.cost_price !== undefined) { fields.push('cost_price = ?'); values.push(updates.cost_price); }
    if (updates.selling_price !== undefined) { fields.push('selling_price = ?'); values.push(updates.selling_price); }
    if (updates.stock !== undefined) { fields.push('stock = ?'); values.push(updates.stock); }
    if (updates.low_stock_threshold !== undefined) { fields.push('low_stock_threshold = ?'); values.push(updates.low_stock_threshold); }
    if (updates.is_active !== undefined) { fields.push('is_active = ?'); values.push(updates.is_active ? 1 : 0); }
    
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    const sql = `UPDATE products SET ${fields.join(', ')} WHERE id = ?`;
    const result = db.run(sql, values);
    
    if (result.changes === 0) {
      return { success: false, error: 'Product not found' };
    }
    
    return { success: true };
  } catch (error) {
    console.error('[Products:Update]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('products:adjustStock', async (event, { productId, quantity, reason, userId }) => {
  try {
    const db = await getDB();
    
    db.run('BEGIN TRANSACTION');
    
    const productResult = db.exec('SELECT stock, name FROM products WHERE id = ?', [productId]);
    if (!productResult.length || productResult[0].values.length === 0) {
      db.run('ROLLBACK');
      return { success: false, error: 'Product not found' };
    }
    
    const beforeStock = productResult[0].values[0][0];
    const productName = productResult[0].values[0][1];
    const afterStock = beforeStock + quantity;
    
    if (afterStock < 0) {
      db.run('ROLLBACK');
      return { success: false, error: `Insufficient stock. Current: ${beforeStock}, Requested change: ${quantity}` };
    }
    
    db.run('UPDATE products SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [afterStock, productId]);
    
    let type = 'adjustment';
    if (quantity > 0) type = 'restock';
    if (quantity < 0) type = 'adjustment';
    
    db.run(`
      INSERT INTO inventory_transactions 
      (product_id, type, quantity, before_stock, after_stock, reason, user_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [productId, type, quantity, beforeStock, afterStock, reason, userId]);
    
    db.run('COMMIT');
    
    return { success: true, beforeStock, afterStock, productName };
  } catch (error) {
    db.run('ROLLBACK');
    console.error('[Stock Adjustment Error]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('products:delete', async (event, { id, hardDelete = false }) => {
  try {
    const db = await getDB();
    
    if (hardDelete) {
      const result = db.run('DELETE FROM products WHERE id = ?', [id]);
      return { success: result.changes > 0 };
    } else {
      const result = db.run('UPDATE products SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [id]);
      return { success: result.changes > 0 };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ============================================================
// SALE OPERATIONS (ADDED FOR STEP 2)
// ============================================================

ipcMain.handle('sale:complete', async (event, saleData) => {
  const db = await getDB();
  
  try {
    db.run('BEGIN TRANSACTION');
    
    // Generate receipt number: YYYYMMDD-XXXX
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const lastReceiptResult = db.exec(
      'SELECT receipt_no FROM sales WHERE receipt_no LIKE ? ORDER BY id DESC LIMIT 1',
      [`${today}%`]
    );
    
    let counter = 1;
    if (lastReceiptResult.length > 0 && lastReceiptResult[0].values.length > 0) {
      const lastReceipt = lastReceiptResult[0].values[0][0];
      const lastNum = parseInt(lastReceipt.split('-')[1]);
      counter = lastNum + 1;
    }
    const receiptNo = `${today}-${String(counter).padStart(4, '0')}`;
    
    // Insert sale
    const discountTotal = (saleData.item_discounts || 0) + (saleData.global_discount || 0);
    
    db.run(`
      INSERT INTO sales (
        receipt_no, datetime, subtotal, tax_amount, discount_total, total,
        cash_paid, mobile_paid, card_paid, user_id, status
      ) VALUES (?, CURRENT_TIMESTAMP, ?, ?, ?, ?, ?, ?, ?, ?, 'completed')
    `, [
      receiptNo,
      saleData.subtotal,
      saleData.tax_amount,
      discountTotal,
      saleData.total,
      saleData.cash_paid || 0,
      saleData.mobile_paid || 0,
      saleData.card_paid || 0,
      saleData.user_id
    ]);
    
    const saleIdResult = db.exec('SELECT last_insert_rowid()');
    const saleId = saleIdResult[0].values[0][0];
    
    // Insert sale items and update stock
    for (const item of saleData.items) {
      db.run(`
        INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, discount_amount, total)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [saleId, item.product_id, item.quantity, item.unit_price, item.discount_amount, item.total]);
      
      db.run('UPDATE products SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
        [item.quantity, item.product_id]);
      
      db.run(`
        INSERT INTO inventory_transactions 
        (product_id, type, quantity, before_stock, after_stock, reason, user_id)
        SELECT ?, 'sale', ?, stock, stock - ?, 'POS sale', ?
        FROM products WHERE id = ?
      `, [item.product_id, -item.quantity, item.quantity, saleData.user_id, item.product_id]);
    }
    
    db.run('COMMIT');
    
    return { success: true, sale_id: saleId, receipt_no: receiptNo };
  } catch (error) {
    db.run('ROLLBACK');
    console.error('[Sale Complete Error]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('sale:getReceipt', async (event, saleId) => {
  try {
    const db = await getDB();
    
    const saleResult = db.exec(`
      SELECT s.*, u.full_name as cashier_name
      FROM sales s
      JOIN users u ON u.id = s.user_id
      WHERE s.id = ?
    `, [saleId]);
    
    if (!saleResult.length || saleResult[0].values.length === 0) {
      return { success: false, error: 'Sale not found' };
    }
    
    const saleColumns = saleResult[0].columns;
    const saleRow = saleResult[0].values[0];
    const sale = {};
    saleColumns.forEach((col, idx) => {
      sale[col] = saleRow[idx];
    });
    
    const itemsResult = db.exec(`
      SELECT si.*, p.name
      FROM sale_items si
      JOIN products p ON p.id = si.product_id
      WHERE si.sale_id = ?
    `, [saleId]);
    
    let items = [];
    if (itemsResult.length > 0 && itemsResult[0].values.length > 0) {
      const itemColumns = itemsResult[0].columns;
      items = itemsResult[0].values.map(row => {
        const obj = {};
        itemColumns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    return { success: true, sale, items };
  } catch (error) {
    console.error('[GetReceipt Error]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('printer:print', async (event, saleId) => {
  try {
    const db = await getDB();
    const success = await printReceipt(saleId, db);
    
    if (success) {
      db.run(`
        UPDATE sales SET print_retry_count = 0, status = 'completed'
        WHERE id = ? AND status = 'print_pending'
      `, [saleId]);
    } else {
      db.run(`
        UPDATE sales SET print_retry_count = print_retry_count + 1, status = 'print_pending'
        WHERE id = ?
      `, [saleId]);
    }
    
    return { success };
  } catch (error) {
    console.error('[Print Error]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('products:search', async (event, { query, limit = 20 }) => {
  try {
    const db = await getDB();
    const searchPattern = `%${query}%`;
    const startPattern = `${query}%`;
    
    const result = db.exec(`
      SELECT id, code, name, selling_price, stock
      FROM products 
      WHERE is_active = 1 
        AND (name LIKE ? OR code LIKE ?)
      ORDER BY 
        CASE 
          WHEN code = ? THEN 1
          WHEN name = ? THEN 2
          WHEN code LIKE ? THEN 3
          WHEN name LIKE ? THEN 4
          ELSE 5
        END
      LIMIT ?
    `, [searchPattern, searchPattern, query, query, startPattern, startPattern, limit]);
    
    if (result.length === 0) {
      return { success: true, data: [] };
    }
    
    const columns = result[0].columns;
    const products = result[0].values.map(row => {
      const obj = {};
      columns.forEach((col, idx) => {
        obj[col] = row[idx];
      });
      return obj;
    });
    
    return { success: true, data: products };
  } catch (error) {
    console.error('[Search Error]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// SALES HISTORY HANDLERS (STEP 3)
// ============================================================

ipcMain.handle('sales:getHistory', async (event, { dateFrom, dateTo, status, search, limit = 50, offset = 0 }) => {
  const db = await getDB();
  
  let query = `
    SELECT DISTINCT
      s.id, s.receipt_no, s.datetime, s.subtotal, 
      s.tax_amount, s.discount_total, s.total,
      s.cash_paid, s.mobile_paid, s.card_paid,
      s.status, s.print_retry_count, s.void_reason,
      u.full_name as cashier_name,
      COUNT(si.id) as item_count
    FROM sales s
    LEFT JOIN users u ON u.id = s.user_id
    LEFT JOIN sale_items si ON si.sale_id = s.id
    WHERE 1=1
  `;
  
  const params = [];
  
  if (dateFrom) {
    query += ` AND DATE(s.datetime) >= DATE(?)`;
    params.push(dateFrom);
  }
  if (dateTo) {
    query += ` AND DATE(s.datetime) <= DATE(?)`;
    params.push(dateTo);
  }
  if (status && status !== 'all') {
    query += ` AND s.status = ?`;
    params.push(status);
  }
  if (search && search.trim()) {
    query += ` AND (s.receipt_no LIKE ? OR s.id IN (
      SELECT sale_id FROM sale_items si2 
      JOIN products p ON p.id = si2.product_id 
      WHERE p.name LIKE ? OR p.code LIKE ?
    ))`;
    const searchPattern = `%${search}%`;
    params.push(searchPattern, searchPattern, searchPattern);
  }
  
  query += ` GROUP BY s.id ORDER BY s.datetime DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  
  try {
    const salesResult = db.exec(query, params);
    
    let sales = [];
    if (salesResult.length > 0 && salesResult[0].values.length > 0) {
      const columns = salesResult[0].columns;
      sales = salesResult[0].values.map(row => {
        const obj = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    // Get total count for pagination
    let countQuery = `SELECT COUNT(DISTINCT s.id) as total FROM sales s WHERE 1=1`;
    const countParams = [];
    
    if (dateFrom) {
      countQuery += ` AND DATE(s.datetime) >= DATE(?)`;
      countParams.push(dateFrom);
    }
    if (dateTo) {
      countQuery += ` AND DATE(s.datetime) <= DATE(?)`;
      countParams.push(dateTo);
    }
    if (status && status !== 'all') {
      countQuery += ` AND s.status = ?`;
      countParams.push(status);
    }
    if (search && search.trim()) {
      countQuery += ` AND (s.receipt_no LIKE ? OR s.id IN (
        SELECT sale_id FROM sale_items si2 
        JOIN products p ON p.id = si2.product_id 
        WHERE p.name LIKE ? OR p.code LIKE ?
      ))`;
      const searchPattern = `%${search}%`;
      countParams.push(searchPattern, searchPattern, searchPattern);
    }
    
    const countResult = db.exec(countQuery, countParams);
    let total = 0;
    if (countResult.length > 0 && countResult[0].values.length > 0) {
      total = countResult[0].values[0][0];
    }
    
    return { success: true, data: sales, total: total };
  } catch (error) {
    console.error('[Sales:GetHistory]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('sales:getDetails', async (event, saleId) => {
  try {
    const db = await getDB();
    const result = db.exec(`
      SELECT si.id, si.quantity, si.unit_price, 
             si.discount_amount, si.total,
             p.code, p.name
      FROM sale_items si
      JOIN products p ON p.id = si.product_id
      WHERE si.sale_id = ?
      ORDER BY si.id
    `, [saleId]);
    
    let items = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      items = result[0].values.map(row => {
        const obj = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    return { success: true, data: items };
  } catch (error) {
    console.error('[Sales:GetDetails]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('sales:getStats', async (event, { dateFrom, dateTo }) => {
  try {
    const db = await getDB();
    let query = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'voided' THEN 1 ELSE 0 END) as voided,
        SUM(CASE WHEN status = 'print_pending' THEN 1 ELSE 0 END) as print_pending
      FROM sales s
      WHERE 1=1
    `;
    const params = [];
    
    if (dateFrom) {
      query += ` AND DATE(s.datetime) >= DATE(?)`;
      params.push(dateFrom);
    }
    if (dateTo) {
      query += ` AND DATE(s.datetime) <= DATE(?)`;
      params.push(dateTo);
    }
    
    const result = db.exec(query, params);
    
    let stats = { total: 0, completed: 0, voided: 0, print_pending: 0 };
    if (result.length > 0 && result[0].values.length > 0) {
      const row = result[0].values[0];
      stats = {
        total: row[0] || 0,
        completed: row[1] || 0,
        voided: row[2] || 0,
        print_pending: row[3] || 0
      };
    }
    
    return { success: true, data: stats };
  } catch (error) {
    console.error('[Sales:GetStats]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('sales:void', async (event, { saleId, reason, userId }) => {
  const db = await getDB();
  
  try {
    db.run('BEGIN TRANSACTION');
    
    // Check if already voided
    const saleResult = db.exec('SELECT status, receipt_no FROM sales WHERE id = ?', [saleId]);
    if (!saleResult.length || saleResult[0].values.length === 0) {
      db.run('ROLLBACK');
      return { success: false, error: 'Sale not found' };
    }
    
    const status = saleResult[0].values[0][0];
    const receiptNo = saleResult[0].values[0][1];
    
    if (status === 'voided') {
      db.run('ROLLBACK');
      return { success: false, error: 'Sale already voided' };
    }
    
    console.log(`[Void] Voiding sale ${receiptNo} (ID: ${saleId}) - Reason: ${reason}`);
    
    // Update sale status
    db.run(`
      UPDATE sales 
      SET status = 'voided', void_reason = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [reason, saleId]);
    
    // Return stock to inventory
    db.run(`
      UPDATE products 
      SET stock = stock + si.quantity, updated_at = CURRENT_TIMESTAMP
      FROM sale_items si
      WHERE si.sale_id = ? AND products.id = si.product_id
    `, [saleId]);
    
    // Log inventory transactions
    db.run(`
      INSERT INTO inventory_transactions 
      (product_id, type, quantity, before_stock, after_stock, reason, user_id)
      SELECT 
        si.product_id, 'return', si.quantity, 
        p.stock - si.quantity, p.stock, 
        ?, ?
      FROM sale_items si
      JOIN products p ON p.id = si.product_id
      WHERE si.sale_id = ?
    `, [`Void sale: ${reason}`, userId, saleId]);
    
    db.run('COMMIT');
    console.log(`[Void] Sale ${saleId} voided successfully`);
    
    return { success: true };
  } catch (error) {
    db.run('ROLLBACK');
    console.error('[Void Error]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// DAILY CLOSING HANDLERS (STEP 4)
// ============================================================

ipcMain.handle('closing:check', async (event, closeDate) => {
  const db = await getDB();
  try {
    const result = db.exec(`
      SELECT dc.*, u.full_name as closed_by_name
      FROM daily_closing dc
      JOIN users u ON u.id = dc.closed_by_user_id
      WHERE dc.close_date = ?
    `, [closeDate]);
    
    let closingData = null;
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      const row = result[0].values[0];
      closingData = {};
      columns.forEach((col, idx) => {
        closingData[col] = row[idx];
      });
    }
    
    return { 
      success: true, 
      isClosed: !!closingData,
      closingData: closingData || null
    };
  } catch (error) {
    console.error('[Closing:Check]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('closing:getOpeningCash', async () => {
  const db = await getDB();
  try {
    const today = new Date().toISOString().slice(0, 10);
    const result = db.exec(`
      SELECT closing_cash FROM daily_closing 
      WHERE close_date < ? 
      ORDER BY close_date DESC LIMIT 1
    `, [today]);
    
    let openingCash = 0;
    if (result.length > 0 && result[0].values.length > 0) {
      openingCash = result[0].values[0][0];
    }
    
    return { success: true, openingCash: openingCash };
  } catch (error) {
    console.error('[Closing:GetOpeningCash]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('closing:getShift', async (event, closeDate) => {
  const db = await getDB();
  try {
    // Get opening cash from previous closing
    const openingCashResult = db.exec(`
      SELECT closing_cash FROM daily_closing 
      WHERE close_date < ? 
      ORDER BY close_date DESC LIMIT 1
    `, [closeDate]);
    let openingCash = 0;
    if (openingCashResult.length > 0 && openingCashResult[0].values.length > 0) {
      openingCash = openingCashResult[0].values[0][0];
    }
    
    // Get today's sales totals - FIXED: removed ambiguous column, use s.total
    const salesResult = db.exec(`
      SELECT 
        COALESCE(SUM(s.cash_paid), 0) as cash_total,
        COALESCE(SUM(s.mobile_paid), 0) as mobile_total,
        COALESCE(SUM(s.card_paid), 0) as card_total,
        COALESCE(SUM(s.total), 0) as total_sales,
        COUNT(DISTINCT s.id) as transaction_count,
        COALESCE(AVG(s.total), 0) as average_ticket,
        COALESCE(SUM(si.quantity), 0) as items_sold
      FROM sales s
      LEFT JOIN sale_items si ON si.sale_id = s.id
      WHERE DATE(s.datetime) = DATE(?)
        AND s.status = 'completed'
    `, [closeDate]);
    
    let cashTotal = 0, mobileTotal = 0, cardTotal = 0, totalSales = 0;
    let transactionCount = 0, averageTicket = 0, itemsSold = 0;
    
    if (salesResult.length > 0 && salesResult[0].values.length > 0) {
      const row = salesResult[0].values[0];
      cashTotal = row[0] || 0;
      mobileTotal = row[1] || 0;
      cardTotal = row[2] || 0;
      totalSales = row[3] || 0;
      transactionCount = row[4] || 0;
      averageTicket = row[5] || 0;
      itemsSold = row[6] || 0;
    }
    
    // Calculate percentages
    const total = totalSales;
    const cashPercentage = total > 0 ? ((cashTotal / total) * 100).toFixed(1) : 0;
    const mobilePercentage = total > 0 ? ((mobileTotal / total) * 100).toFixed(1) : 0;
    const cardPercentage = total > 0 ? ((cardTotal / total) * 100).toFixed(1) : 0;
    
    const expectedCash = openingCash + cashTotal;
    
    return {
      success: true,
      data: {
        cash_total: cashTotal,
        mobile_total: mobileTotal,
        card_total: cardTotal,
        total_sales: totalSales,
        transaction_count: transactionCount,
        average_ticket: averageTicket,
        items_sold: itemsSold,
        expected_cash: expectedCash,
        opening_cash: openingCash,
        cash_percentage: parseFloat(cashPercentage),
        mobile_percentage: parseFloat(mobilePercentage),
        card_percentage: parseFloat(cardPercentage)
      }
    };
  } catch (error) {
    console.error('[Closing:GetShift]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('closing:getCashierSales', async (event, closeDate) => {
  const db = await getDB();
  try {
    const result = db.exec(`
      SELECT 
        u.full_name as cashier_name,
        COUNT(s.id) as transaction_count,
        COALESCE(SUM(s.total), 0) as total,
        COALESCE(AVG(s.total), 0) as average
      FROM sales s
      JOIN users u ON u.id = s.user_id
      WHERE DATE(s.datetime) = DATE(?)
        AND s.status = 'completed'
      GROUP BY u.id
      ORDER BY total DESC
    `, [closeDate]);
    
    let cashiers = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      cashiers = result[0].values.map(row => {
        const obj = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    return { success: true, data: cashiers };
  } catch (error) {
    console.error('[Closing:GetCashierSales]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('closing:getTopProducts', async (event, closeDate) => {
  const db = await getDB();
  try {
    const result = db.exec(`
      SELECT 
        p.name,
        SUM(si.quantity) as quantity_sold,
        SUM(si.total) as revenue
      FROM sale_items si
      JOIN sales s ON s.id = si.sale_id
      JOIN products p ON p.id = si.product_id
      WHERE DATE(s.datetime) = DATE(?)
        AND s.status = 'completed'
      GROUP BY p.id
      ORDER BY quantity_sold DESC
      LIMIT 10
    `, [closeDate]);
    
    let products = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      products = result[0].values.map(row => {
        const obj = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    return { success: true, data: products };
  } catch (error) {
    console.error('[Closing:GetTopProducts]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('closing:getHourlyBreakdown', async (event, closeDate) => {
  const db = await getDB();
  try {
    const result = db.exec(`
      SELECT 
        strftime('%H', datetime) as hour,
        COUNT(*) as count,
        COALESCE(SUM(total), 0) as total
      FROM sales
      WHERE DATE(datetime) = DATE(?)
        AND status = 'completed'
      GROUP BY hour
      ORDER BY hour
    `, [closeDate]);
    
    let hourly = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      hourly = result[0].values.map(row => {
        const obj = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    return { success: true, data: hourly };
  } catch (error) {
    console.error('[Closing:GetHourlyBreakdown]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('closing:save', async (event, closingData) => {
  const db = await getDB();
  
  try {
    db.run('BEGIN TRANSACTION');
    
    // Check if already closed
    const existingResult = db.exec('SELECT id FROM daily_closing WHERE close_date = ?', [closingData.close_date]);
    if (existingResult.length > 0 && existingResult[0].values.length > 0) {
      db.run('ROLLBACK');
      throw new Error('This day has already been closed');
    }
    
    // Insert closing record
    db.run(`
      INSERT INTO daily_closing (
        close_date, opening_cash, closing_cash, cash_sales_total,
        mobile_sales_total, card_sales_total, total_sales,
        expected_cash, cash_difference, discrepancy_note, closed_by_user_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      closingData.close_date,
      closingData.opening_cash,
      closingData.closing_cash,
      closingData.cash_sales_total || 0,
      closingData.mobile_sales_total || 0,
      closingData.card_sales_total || 0,
      closingData.total_sales || 0,
      closingData.expected_cash,
      closingData.cash_difference,
      closingData.discrepancy_note || null,
      closingData.closed_by_user_id
    ]);
    
    db.run('COMMIT');
    return { success: true };
  } catch (error) {
    db.run('ROLLBACK');
    console.error('[Closing:Save]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('closing:print', async (event, closeDate) => {
  const db = await getDB();
  try {
    // Fetch closing data
    const closingResult = db.exec(`
      SELECT dc.*, u.full_name as closed_by_name
      FROM daily_closing dc
      JOIN users u ON u.id = dc.closed_by_user_id
      WHERE dc.close_date = ?
    `, [closeDate]);
    
    if (!closingResult.length || closingResult[0].values.length === 0) {
      throw new Error('No closing record found for this date');
    }
    
    const closingColumns = closingResult[0].columns;
    const closingRow = closingResult[0].values[0];
    const closing = {};
    closingColumns.forEach((col, idx) => {
      closing[col] = closingRow[idx];
    });
    
    // Fetch cashier sales
    const cashiersResult = db.exec(`
      SELECT u.full_name as cashier_name, COUNT(s.id) as transaction_count, COALESCE(SUM(s.total), 0) as total
      FROM sales s
      JOIN users u ON u.id = s.user_id
      WHERE DATE(s.datetime) = DATE(?) AND s.status = 'completed'
      GROUP BY u.id
    `, [closeDate]);
    
    let cashiers = [];
    if (cashiersResult.length > 0 && cashiersResult[0].values.length > 0) {
      const cashierColumns = cashiersResult[0].columns;
      cashiers = cashiersResult[0].values.map(row => {
        const obj = {};
        cashierColumns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    // Fetch top products
    const productsResult = db.exec(`
      SELECT p.name, SUM(si.quantity) as quantity_sold, SUM(si.total) as revenue
      FROM sale_items si
      JOIN sales s ON s.id = si.sale_id
      JOIN products p ON p.id = si.product_id
      WHERE DATE(s.datetime) = DATE(?) AND s.status = 'completed'
      GROUP BY p.id ORDER BY quantity_sold DESC LIMIT 5
    `, [closeDate]);
    
    let products = [];
    if (productsResult.length > 0 && productsResult[0].values.length > 0) {
      const productColumns = productsResult[0].columns;
      products = productsResult[0].values.map(row => {
        const obj = {};
        productColumns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    // Build printable report
    const separator = '================================';
    const lineWidth = 48;
    
    let report = [];
    
    const centerText = (text, width) => {
      const padding = Math.max(0, Math.floor((width - text.length) / 2));
      return ' '.repeat(padding) + text;
    };
    
    report.push(centerText('DAILY CLOSING REPORT', lineWidth));
    report.push(centerText('YOUR STORE NAME', lineWidth));
    report.push(centerText(new Date(closing.close_date).toLocaleDateString(), lineWidth));
    report.push(separator);
    report.push(`Total Sales: $${(closing.total_sales || 0).toFixed(2)}`);
    report.push(`Transactions: ${closing.transaction_count || 0}`);
    report.push(`Average Ticket: $${((closing.total_sales || 0) / (closing.transaction_count || 1)).toFixed(2)}`);
    report.push(separator);
    report.push('PAYMENT BREAKDOWN');
    report.push(`  Cash: $${(closing.cash_sales_total || 0).toFixed(2)}`);
    report.push(`  Mobile: $${(closing.mobile_sales_total || 0).toFixed(2)}`);
    report.push(`  Card: $${(closing.card_sales_total || 0).toFixed(2)}`);
    report.push(separator);
    report.push('CASH RECONCILIATION');
    report.push(`  Opening Cash: $${(closing.opening_cash || 0).toFixed(2)}`);
    report.push(`  Expected Cash: $${(closing.expected_cash || 0).toFixed(2)}`);
    report.push(`  Actual Cash: $${(closing.closing_cash || 0).toFixed(2)}`);
    report.push(`  Difference: $${(closing.cash_difference || 0).toFixed(2)}`);
    if (closing.discrepancy_note) {
      report.push(`  Note: ${closing.discrepancy_note}`);
    }
    report.push(separator);
    
    if (cashiers.length > 0) {
      report.push('SALES BY CASHIER');
      for (const c of cashiers) {
        report.push(`  ${c.cashier_name}: ${c.transaction_count} sales - $${c.total.toFixed(2)}`);
      }
      report.push(separator);
    }
    
    if (products.length > 0) {
      report.push('TOP PRODUCTS');
      for (let i = 0; i < products.length; i++) {
        report.push(`  ${i+1}. ${products[i].name}: ${products[i].quantity_sold} units - $${products[i].revenue.toFixed(2)}`);
      }
      report.push(separator);
    }
    
    report.push(centerText('Thank you!', lineWidth));
    report.push(centerText(new Date().toLocaleString(), lineWidth));
    report.push('\n\n\n');
    
    const reportText = report.join('\n');
    
    // Print using file fallback
    const fs = require('fs');
    const tempPath = require('path').join(process.env.TEMP || '/tmp', `closing_report_${closeDate}.txt`);
    fs.writeFileSync(tempPath, reportText);
    
    if (process.platform === 'win32') {
      const { exec } = require('child_process');
      exec(`notepad /p "${tempPath}"`, (err) => {
        if (err) console.error('[Print] Windows print failed:', err);
      });
    }
    
    return { success: true };
  } catch (error) {
    console.error('[Closing:Print]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// STAFF MANAGEMENT HANDLERS (STEP 5)
// ============================================================

ipcMain.handle('users:getAll', async () => {
  const db = await getDB();
  try {
    const result = db.exec(`
      SELECT 
        u.id, u.username, u.full_name, u.role, u.is_active, u.created_at,
        (SELECT login_time FROM user_sessions WHERE user_id = u.id ORDER BY login_time DESC LIMIT 1) as last_login
      FROM users u
      ORDER BY u.created_at DESC
    `);
    
    let users = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      users = result[0].values.map(row => {
        const obj = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    return { success: true, data: users };
  } catch (error) {
    console.error('[Users:GetAll]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('users:create', async (event, userData) => {
  const db = await getDB();
  try {
    // Check if username exists
    const existingResult = db.exec('SELECT id FROM users WHERE username = ?', [userData.username]);
    if (existingResult.length > 0 && existingResult[0].values.length > 0) {
      return { success: false, error: 'Username already exists' };
    }
    
    const hashedPassword = bcrypt.hashSync(userData.password, 10);
    
    db.run(`
      INSERT INTO users (username, password_hash, full_name, role, is_active)
      VALUES (?, ?, ?, ?, 1)
    `, [userData.username, hashedPassword, userData.full_name, userData.role]);
    
    const lastIdResult = db.exec('SELECT last_insert_rowid()');
    const id = lastIdResult[0].values[0][0];
    
    return { success: true, id: id };
  } catch (error) {
    console.error('[Users:Create]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('users:update', async (event, id, updates) => {
  const db = await getDB();
  try {
    const fields = [];
    const values = [];
    
    if (updates.full_name) { fields.push('full_name = ?'); values.push(updates.full_name); }
    if (updates.role) { fields.push('role = ?'); values.push(updates.role); }
    
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
    const result = db.run(sql, values);
    
    return { success: result.changes > 0 };
  } catch (error) {
    console.error('[Users:Update]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('users:resetPassword', async (event, id, newPassword) => {
  const db = await getDB();
  try {
    const hashedPassword = bcrypt.hashSync(newPassword, 10);
    const result = db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hashedPassword, id]);
    return { success: result.changes > 0 };
  } catch (error) {
    console.error('[Users:ResetPassword]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('users:toggleActive', async (event, id, isActive) => {
  const db = await getDB();
  try {
    const result = db.run('UPDATE users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
    return { success: result.changes > 0 };
  } catch (error) {
    console.error('[Users:ToggleActive]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('users:delete', async (event, id) => {
  const db = await getDB();
  try {
    // Check if trying to delete last admin
    const adminCountResult = db.exec("SELECT COUNT(*) as count FROM users WHERE role = 'admin' AND is_active = 1");
    const adminCount = adminCountResult.length > 0 && adminCountResult[0].values.length > 0 ? adminCountResult[0].values[0][0] : 0;
    
    const userResult = db.exec('SELECT role FROM users WHERE id = ?', [id]);
    const userRole = (userResult.length > 0 && userResult[0].values.length > 0) ? userResult[0].values[0][0] : null;
    
    if (userRole === 'admin' && adminCount <= 1) {
      return { success: false, error: 'Cannot delete the last admin user' };
    }
    
    const result = db.run('DELETE FROM users WHERE id = ?', [id]);
    return { success: result.changes > 0 };
  } catch (error) {
    console.error('[Users:Delete]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('users:getSessions', async (event, userId) => {
  const db = await getDB();
  try {
    const result = db.exec(`
      SELECT * FROM user_sessions 
      WHERE user_id = ? 
      ORDER BY login_time DESC 
      LIMIT 50
    `, [userId]);
    
    let sessions = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      sessions = result[0].values.map(row => {
        const obj = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    return { success: true, data: sessions };
  } catch (error) {
    console.error('[Users:GetSessions]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('users:recordLogout', async (event, userId) => {
  const db = await getDB();
  try {
    // Update the most recent open session
    const result = db.run(`
      UPDATE user_sessions 
      SET logout_time = CURRENT_TIMESTAMP 
      WHERE user_id = ? AND logout_time IS NULL 
      ORDER BY login_time DESC LIMIT 1
    `, [userId]);
    
    return { success: true };
  } catch (error) {
    console.error('[Users:RecordLogout]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// SETTINGS HANDLERS (STEP 6)
// ============================================================

ipcMain.handle('settings:getAll', async () => {
  const db = await getDB();
  try {
    const result = db.exec('SELECT key, value FROM settings');
    const settingsMap = {};
    if (result.length > 0 && result[0].values.length > 0) {
      for (const row of result[0].values) {
        settingsMap[row[0]] = row[1];
      }
    }
    return { success: true, data: settingsMap };
  } catch (error) {
    console.error('[Settings:GetAll]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('settings:set', async (event, key, value) => {
  const db = await getDB();
  try {
    db.run(`
      INSERT INTO settings (key, value, updated_at) 
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = CURRENT_TIMESTAMP
    `, [key, String(value), String(value)]);
    return { success: true };
  } catch (error) {
    console.error('[Settings:Set]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// TAX RATES HANDLERS (STEP 6)
// ============================================================

ipcMain.handle('tax:getAll', async () => {
  const db = await getDB();
  try {
    const result = db.exec('SELECT * FROM tax_rates ORDER BY rate DESC');
    let rates = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      rates = result[0].values.map(row => {
        const obj = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    return { success: true, data: rates };
  } catch (error) {
    console.error('[Tax:GetAll]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('tax:create', async (event, taxData) => {
  const db = await getDB();
  try {
    db.run(`
      INSERT INTO tax_rates (name, rate, is_default, is_active)
      VALUES (?, ?, ?, 1)
    `, [taxData.name, taxData.rate, taxData.is_default ? 1 : 0]);
    
    const lastIdResult = db.exec('SELECT last_insert_rowid()');
    const id = lastIdResult[0].values[0][0];
    
    if (taxData.is_default) {
      db.run('UPDATE tax_rates SET is_default = 0 WHERE id != ?', [id]);
    }
    
    return { success: true, id: id };
  } catch (error) {
    console.error('[Tax:Create]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('tax:update', async (event, id, taxData) => {
  const db = await getDB();
  try {
    db.run(`
      UPDATE tax_rates 
      SET name = ?, rate = ?, is_default = ?
      WHERE id = ?
    `, [taxData.name, taxData.rate, taxData.is_default ? 1 : 0, id]);
    
    if (taxData.is_default) {
      db.run('UPDATE tax_rates SET is_default = 0 WHERE id != ?', [id]);
    }
    
    return { success: true };
  } catch (error) {
    console.error('[Tax:Update]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('tax:setDefault', async (event, id) => {
  const db = await getDB();
  try {
    db.run('UPDATE tax_rates SET is_default = 0');
    db.run('UPDATE tax_rates SET is_default = 1 WHERE id = ?', [id]);
    return { success: true };
  } catch (error) {
    console.error('[Tax:SetDefault]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('tax:delete', async (event, id) => {
  const db = await getDB();
  try {
    const taxResult = db.exec('SELECT is_default FROM tax_rates WHERE id = ?', [id]);
    const isDefault = taxResult.length > 0 && taxResult[0].values.length > 0 ? taxResult[0].values[0][0] : false;
    
    if (isDefault) {
      return { success: false, error: 'Cannot delete default tax rate' };
    }
    
    db.run('DELETE FROM tax_rates WHERE id = ?', [id]);
    return { success: true };
  } catch (error) {
    console.error('[Tax:Delete]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// CUSTOMER HANDLERS (STEP 6)
// ============================================================

ipcMain.handle('customers:getAll', async () => {
  const db = await getDB();
  try {
    const result = db.exec(`
      SELECT * FROM customers ORDER BY total_spent DESC, name ASC
    `);
    
    let customers = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      customers = result[0].values.map(row => {
        const obj = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    return { success: true, data: customers };
  } catch (error) {
    console.error('[Customers:GetAll]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('customers:create', async (event, customerData) => {
  const db = await getDB();
  try {
    db.run(`
      INSERT INTO customers (name, phone, email)
      VALUES (?, ?, ?)
    `, [customerData.name, customerData.phone || null, customerData.email || null]);
    
    const lastIdResult = db.exec('SELECT last_insert_rowid()');
    const id = lastIdResult[0].values[0][0];
    
    return { success: true, id: id };
  } catch (error) {
    console.error('[Customers:Create]', error);
    if (error.message.includes('UNIQUE')) {
      return { success: false, error: 'Phone number already exists' };
    }
    return { success: false, error: error.message };
  }
});

ipcMain.handle('customers:update', async (event, id, customerData) => {
  const db = await getDB();
  try {
    db.run(`
      UPDATE customers 
      SET name = ?, phone = ?, email = ?
      WHERE id = ?
    `, [customerData.name, customerData.phone || null, customerData.email || null, id]);
    
    return { success: true };
  } catch (error) {
    console.error('[Customers:Update]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('customers:delete', async (event, id) => {
  const db = await getDB();
  try {
    // Check if customer has sales
    const salesResult = db.exec('SELECT COUNT(*) as count FROM sales WHERE customer_id = ?', [id]);
    const hasSales = salesResult.length > 0 && salesResult[0].values.length > 0 ? salesResult[0].values[0][0] : 0;
    
    if (hasSales > 0) {
      return { success: false, error: 'Cannot delete customer with purchase history' };
    }
    
    db.run('DELETE FROM customers WHERE id = ?', [id]);
    return { success: true };
  } catch (error) {
    console.error('[Customers:Delete]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('customers:getHistory', async (event, customerId) => {
  const db = await getDB();
  try {
    const result = db.exec(`
      SELECT s.*, u.full_name as cashier_name
      FROM sales s
      JOIN users u ON u.id = s.user_id
      WHERE s.customer_id = ?
      ORDER BY s.datetime DESC
      LIMIT 50
    `, [customerId]);
    
    let sales = [];
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      sales = result[0].values.map(row => {
        const obj = {};
        columns.forEach((col, idx) => {
          obj[col] = row[idx];
        });
        return obj;
      });
    }
    
    return { success: true, data: sales };
  } catch (error) {
    console.error('[Customers:GetHistory]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// BACKUP & RESTORE HANDLERS (STEP 6)
// ============================================================

ipcMain.handle('backup:create', async () => {
  const fs = require('fs');
  const path = require('path');
  try {
    const backupDir = path.join(process.env.APPDATA || process.cwd(), 'POS System', 'backups');
    
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupPath = path.join(backupDir, `pos_backup_${timestamp}.db`);
    
    // Get current database path
    const dbPath = process.env.NODE_ENV === 'development'
      ? path.join(process.cwd(), 'data', 'pos.db')
      : path.join(process.env.APPDATA, 'POS System', 'data', 'pos.db');
    
    fs.copyFileSync(dbPath, backupPath);
    
    return { success: true, filename: backupPath };
  } catch (error) {
    console.error('[Backup Error]', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('backup:restore', async (event, buffer) => {
  const fs = require('fs');
  const path = require('path');
  try {
    // Close current database connection
    closeDatabase();
    
    // Write buffer to database file
    const dbPath = process.env.NODE_ENV === 'development'
      ? path.join(process.cwd(), 'data', 'pos.db')
      : path.join(process.env.APPDATA, 'POS System', 'data', 'pos.db');
    
    fs.writeFileSync(dbPath, Buffer.from(buffer));
    
    // Re-initialize database connection
    await initializeDatabase();
    
    return { success: true };
  } catch (error) {
    console.error('[Restore Error]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// SYSTEM HANDLER - Get Database Path (for Settings page)
// ============================================================

ipcMain.handle('system:getDbPath', async () => {
  const fs = require('fs');
  const path = require('path');
  const dbPath = process.env.NODE_ENV === 'development'
    ? path.join(process.cwd(), 'data', 'pos.db')
    : path.join(process.env.APPDATA || process.env.HOME, 'POS System', 'data', 'pos.db');
  
  return { success: true, path: dbPath };
});

// ============================================================
// PROFIT DATA HANDLER - Stripe Grade 2026
// ============================================================

ipcMain.handle('getProfitData', async (event, closeDate) => {
  const db = await getDB();
  try {
    // Get total revenue for the day
    const revenueResult = db.exec(`
      SELECT COALESCE(SUM(total), 0) as total_revenue
      FROM sales
      WHERE DATE(datetime) = DATE(?)
        AND status = 'completed'
    `, [closeDate]);
    
    const totalRevenue = revenueResult[0]?.values[0][0] || 0;
    
    // Get COGS (Cost of Goods Sold) - sum of cost_price × quantity for sold items
    const cogsResult = db.exec(`
      SELECT COALESCE(SUM(p.cost_price * si.quantity), 0) as cogs
      FROM sale_items si
      JOIN sales s ON s.id = si.sale_id
      JOIN products p ON p.id = si.product_id
      WHERE DATE(s.datetime) = DATE(?)
        AND s.status = 'completed'
    `, [closeDate]);
    
    const cogs = cogsResult[0]?.values[0][0] || 0;
    
    // Get total discounts
    const discountsResult = db.exec(`
      SELECT COALESCE(SUM(discount_total), 0) as total_discounts
      FROM sales
      WHERE DATE(datetime) = DATE(?)
        AND status = 'completed'
    `, [closeDate]);
    
    const totalDiscounts = discountsResult[0]?.values[0][0] || 0;
    
    // Get total tax collected
    const taxResult = db.exec(`
      SELECT COALESCE(SUM(tax_amount), 0) as total_tax
      FROM sales
      WHERE DATE(datetime) = DATE(?)
        AND status = 'completed'
    `, [closeDate]);
    
    const totalTax = taxResult[0]?.values[0][0] || 0;
    
    // Calculate profits
    const grossProfit = totalRevenue - cogs;
    const netProfit = grossProfit - totalDiscounts - totalTax;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
    
    return {
      success: true,
      data: {
        total_revenue: totalRevenue,
        cogs: cogs,
        gross_profit: grossProfit,
        total_discounts: totalDiscounts,
        total_tax: totalTax,
        net_profit: netProfit,
        margin: profitMargin
      }
    };
  } catch (error) {
    console.error('[Profit Data Error]', error);
    return { success: false, error: error.message };
  }
});

// ============================================================
// APP LIFECYCLE
// ============================================================

app.whenReady().then(async () => {
  await initializeDatabase();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    closeDatabase();
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});