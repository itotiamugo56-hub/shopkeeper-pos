-- Enable WAL for performance
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;

-- ============================================================
-- CORE TABLES
-- ============================================================

-- USERS (Authentication & Roles)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'cashier')),
    full_name TEXT NOT NULL,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- PRODUCTS (Inventory Asset)
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'General',
    cost_price DECIMAL(10,2) NOT NULL DEFAULT 0,
    selling_price DECIMAL(10,2) NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    low_stock_threshold INTEGER DEFAULT 5,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- INVENTORY TRANSACTIONS (Audit Trail - Immutable)
CREATE TABLE IF NOT EXISTS inventory_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('sale', 'restock', 'adjustment', 'spoilage', 'return')),
    quantity INTEGER NOT NULL,
    before_stock INTEGER NOT NULL,
    after_stock INTEGER NOT NULL,
    reason TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(product_id) REFERENCES products(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- SALES (Transaction Header)
CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    receipt_no TEXT UNIQUE NOT NULL,
    datetime DATETIME DEFAULT CURRENT_TIMESTAMP,
    subtotal DECIMAL(10,2) NOT NULL,
    tax_amount DECIMAL(10,2) NOT NULL,
    discount_total DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    cash_paid DECIMAL(10,2) DEFAULT 0,
    mobile_paid DECIMAL(10,2) DEFAULT 0,
    card_paid DECIMAL(10,2) DEFAULT 0,
    customer_id INTEGER,
    user_id INTEGER NOT NULL,
    status TEXT DEFAULT 'completed' CHECK(status IN ('completed', 'voided', 'print_pending')),
    void_reason TEXT,
    print_retry_count INTEGER DEFAULT 0,
    FOREIGN KEY(customer_id) REFERENCES customers(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- SALE ITEMS (Line Items)
CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    FOREIGN KEY(sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    FOREIGN KEY(product_id) REFERENCES products(id)
);

-- CUSTOMERS (Loyalty - Optional)
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT UNIQUE,
    email TEXT,
    total_spent DECIMAL(10,2) DEFAULT 0,
    visit_count INTEGER DEFAULT 0,
    last_visit DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- TAX RATES (Configurable)
CREATE TABLE IF NOT EXISTS tax_rates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    rate DECIMAL(5,2) NOT NULL,
    is_default BOOLEAN DEFAULT 0,
    is_active BOOLEAN DEFAULT 1
);

-- DAILY CLOSING (Snapshots)
CREATE TABLE IF NOT EXISTS daily_closing (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    close_date DATE NOT NULL UNIQUE,
    opening_cash DECIMAL(10,2) NOT NULL,
    closing_cash DECIMAL(10,2) NOT NULL,
    cash_sales_total DECIMAL(10,2) NOT NULL,
    mobile_sales_total DECIMAL(10,2) NOT NULL,
    card_sales_total DECIMAL(10,2) NOT NULL,
    total_sales DECIMAL(10,2) NOT NULL,
    expected_cash DECIMAL(10,2) NOT NULL,
    cash_difference DECIMAL(10,2) NOT NULL,
    discrepancy_note TEXT,
    closed_by_user_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(closed_by_user_id) REFERENCES users(id)
);

-- USER SESSIONS (Login Tracking)
CREATE TABLE IF NOT EXISTS user_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    login_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    logout_time DATETIME,
    ip_address TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- SETTINGS (System Configuration)
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_products_code ON products(code);
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory_transactions(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_date ON inventory_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_sales_datetime ON sales(datetime);
CREATE INDEX IF NOT EXISTS idx_sales_receipt ON sales(receipt_no);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- ============================================================
-- SEED DATA
-- ============================================================

-- Default Admin (password: admin123)
INSERT OR IGNORE INTO users (username, password_hash, role, full_name) 
VALUES ('admin', '$2a$10$rQKJqLqZzZzZzZzZzZzZzu', 'admin', 'System Administrator');

-- Default Cashier (password: cashier123)
INSERT OR IGNORE INTO users (username, password_hash, role, full_name) 
VALUES ('cashier', '$2a$10$rQKJqLqZzZzZzZzZzZzZzu', 'cashier', 'Store Cashier');

-- Default Tax Rates
INSERT OR IGNORE INTO tax_rates (name, rate, is_default, is_active) VALUES 
    ('VAT 16%', 16.00, 1, 1),
    ('Zero-rated', 0.00, 0, 1),
    ('Exempt', 0.00, 0, 1);

-- Default Settings
INSERT OR IGNORE INTO settings (key, value) VALUES 
    ('app_name', 'POS System'),
    ('version', '1.2.0'),
    ('receipt_header', 'YOUR STORE NAME\n================'),
    ('receipt_footer', 'Thank you for shopping!\nHave a great day!'),
    ('customer_loyalty_enabled', '0'),
    ('low_stock_alert_global', '5'),
    ('default_tax_rate_id', '1');

-- ============================================================
-- SAMPLE PRODUCTS (10 items for testing)
-- ============================================================

INSERT OR IGNORE INTO products (code, name, category, cost_price, selling_price, stock, low_stock_threshold) VALUES
    ('001', 'Coca-Cola 500ml', 'Beverages', 0.90, 1.50, 47, 10),
    ('002', 'Pepsi 500ml', 'Beverages', 0.90, 1.50, 35, 10),
    ('003', 'Water 1L', 'Beverages', 0.40, 0.80, 112, 20),
    ('004', 'Potato Chips 50g', 'Snacks', 1.20, 2.00, 28, 5),
    ('005', 'Chocolate Bar', 'Snacks', 0.80, 1.50, 53, 10),
    ('006', 'White Bread', 'Bakery', 1.00, 1.80, 15, 5),
    ('007', 'Fresh Milk 1L', 'Dairy', 1.10, 1.90, 22, 10),
    ('008', 'Eggs 6pcs', 'Dairy', 1.20, 2.20, 41, 10),
    ('009', 'Tomato Sauce', 'Groceries', 0.70, 1.20, 68, 15),
    ('010', 'Pasta 500g', 'Groceries', 0.85, 1.40, 33, 10);

-- Sample Customer (optional loyalty)
INSERT OR IGNORE INTO customers (name, phone, email) VALUES 
    ('Walk-in Customer', '', ''),
    ('John Doe', '+254700000001', 'john@example.com');