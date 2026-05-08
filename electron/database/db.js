const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

// Database path
const DB_PATH = process.env.NODE_ENV === 'development'
  ? path.join(process.cwd(), 'data', 'pos.db')
  : path.join(process.env.APPDATA || process.env.HOME, 'POS System', 'data', 'pos.db');

let db = null;
let SQL = null;

function ensureDirectoryExists() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log('[Database] Created directory:', dir);
  }
}

function saveDB() {
  if (db) {
    const data = db.export();
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, Buffer.from(data));
    console.log('[Database] Saved to:', DB_PATH);
  }
}

async function getDB() {
  if (!db) {
    ensureDirectoryExists();
    
    if (!SQL) {
      SQL = await initSqlJs();
      console.log('[Database] SQL.js initialized');
    }
    
    if (fs.existsSync(DB_PATH)) {
      const buffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(buffer);
      console.log('[Database] Loaded existing database from:', DB_PATH);
    } else {
      db = new SQL.Database();
      console.log('[Database] Created new database');
    }
  }
  return db;
}

async function initializeDatabase() {
  const db = await getDB();
  const schemaPath = path.join(__dirname, 'schema.sql');
  
  if (!fs.existsSync(schemaPath)) {
    console.error('[Database] Schema file not found:', schemaPath);
    return false;
  }
  
  const schema = fs.readFileSync(schemaPath, 'utf8');
  const statements = schema.split(';').filter(s => s.trim().length > 0);
  
  try {
    for (const statement of statements) {
      if (statement.trim()) {
        db.run(statement);
      }
    }
    console.log('[Database] Schema initialized successfully');
    
    const adminCheck = db.exec('SELECT password_hash FROM users WHERE username = ?', ['admin']);
    if (adminCheck.length > 0 && adminCheck[0].values.length > 0) {
      const currentHash = adminCheck[0].values[0][0];
      if (currentHash === '$2a$10$rQKJqLqZzZzZzZzZzZzZzu') {
        const adminHash = bcrypt.hashSync('admin123', 10);
        db.run('UPDATE users SET password_hash = ? WHERE username = ?', [adminHash, 'admin']);
        
        const cashierHash = bcrypt.hashSync('cashier123', 10);
        db.run('UPDATE users SET password_hash = ? WHERE username = ?', [cashierHash, 'cashier']);
        
        saveDB();
        console.log('[Database] Default passwords hashed');
      }
    }
    
    saveDB();
    return true;
  } catch (error) {
    console.error('[Database] Initialization error:', error);
    return false;
  }
}

function closeDatabase() {
  if (db) {
    saveDB();
    db.close();
    db = null;
    console.log('[Database] Connection closed');
  }
}

module.exports = { getDB, initializeDatabase, closeDatabase };