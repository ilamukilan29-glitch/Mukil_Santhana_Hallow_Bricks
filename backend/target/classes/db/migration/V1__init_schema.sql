-- Create Roles and Users
CREATE TABLE roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(20) UNIQUE NOT NULL
);

CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE user_roles (
    user_id BIGINT,
    role_id BIGINT,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);

-- Create Products and Raw Materials
CREATE TABLE products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    selling_price DECIMAL(12,2) NOT NULL,
    minimum_stock INT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE raw_materials (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    minimum_stock INT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Suppliers and Purchases
CREATE TABLE suppliers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    address VARCHAR(200),
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE purchases (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    supplier_id BIGINT,
    purchase_date DATE NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);

CREATE TABLE purchase_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    purchase_id BIGINT,
    material_id BIGINT,
    quantity DECIMAL(12,2) NOT NULL,
    rate DECIMAL(12,2) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE CASCADE,
    FOREIGN KEY (material_id) REFERENCES raw_materials(id)
);

-- Customers and Sales
CREATE TABLE customers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    address VARCHAR(200),
    notes VARCHAR(255),
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE sales (
    id VARCHAR(20) PRIMARY KEY,
    date DATE NOT NULL,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20),
    customer_address VARCHAR(200),
    subtotal DECIMAL(12,2) NOT NULL,
    transport_charge DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    grand_total DECIMAL(12,2) NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sale_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sale_id VARCHAR(20),
    product_id BIGINT,
    quantity INT NOT NULL,
    rate DECIMAL(12,2) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Production and usage
CREATE TABLE production (
    id VARCHAR(20) PRIMARY KEY,
    date DATE NOT NULL,
    product_id BIGINT,
    quantity INT NOT NULL,
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE production_material_usage (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    production_id VARCHAR(20),
    material_id BIGINT,
    quantity DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (production_id) REFERENCES production(id) ON DELETE CASCADE,
    FOREIGN KEY (material_id) REFERENCES raw_materials(id)
);

-- Stock Transaction History ledgers
CREATE TABLE raw_material_transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    material_id BIGINT,
    transaction_type VARCHAR(50) NOT NULL,
    quantity DECIMAL(12,2) NOT NULL,
    reference VARCHAR(50) NOT NULL,
    date DATE NOT NULL,
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (material_id) REFERENCES raw_materials(id)
);

CREATE TABLE product_stock_transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT,
    transaction_type VARCHAR(50) NOT NULL,
    quantity INT NOT NULL,
    reference VARCHAR(50) NOT NULL,
    date DATE NOT NULL,
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Operating Expenses
CREATE TABLE expenses (
    id VARCHAR(20) PRIMARY KEY,
    date DATE NOT NULL,
    category VARCHAR(50) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Company Configuration parameters
CREATE TABLE company_settings (
    id INT PRIMARY KEY,
    company_name VARCHAR(100) NOT NULL,
    company_address VARCHAR(255) NOT NULL,
    company_phone VARCHAR(20) NOT NULL,
    company_email VARCHAR(100) NOT NULL,
    invoice_prefix VARCHAR(10) NOT NULL DEFAULT 'INV-',
    default_transport_charge DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    footer_message VARCHAR(255) NOT NULL
);

-- Security logs
CREATE TABLE audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    entity VARCHAR(50) NOT NULL,
    entity_id VARCHAR(50),
    description VARCHAR(255),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- SEED DATA
-- ==========================================

-- Insert Roles
INSERT INTO roles (name) VALUES ('ROLE_ADMIN'), ('ROLE_STAFF');

-- Insert Muthumari admin password pre-hashed using BCrypt (9790070808)
-- Hashed value of '9790070808' is '$2a$10$WpP9DqZqO0jG6.q1Ff20Qumx8N4rGq9p0fW5c4.7wNf/0w59w3Gfa'
INSERT INTO users (username, password, active) VALUES ('Muthumari', '$2a$10$WpP9DqZqO0jG6.q1Ff20Qumx8N4rGq9p0fW5c4.7wNf/0w59w3Gfa', true);
INSERT INTO user_roles (user_id, role_id) VALUES (1, 1);

-- Seed Products
INSERT INTO products (product_code, name, category, unit, selling_price, minimum_stock, active) VALUES
('SB-4', '4" Solid Block', 'SOLID BLOCKS', 'Piece', 8.00, 2000, true),
('SB-6', '6" Solid Block', 'SOLID BLOCKS', 'Piece', 12.00, 1500, true),
('SB-8', '8" Solid Block', 'SOLID BLOCKS', 'Piece', 16.00, 1000, true),
('WR-3', '3 Feet Well Ring', 'CONCRETE WELL RINGS', 'Piece', 2500.00, 30, true),
('WR-4', '4 Feet Well Ring', 'CONCRETE WELL RINGS', 'Piece', 3500.00, 25, true),
('WRL-3', '3 Feet Well Ring Lid', 'WELL RING LIDS', 'Piece', 800.00, 25, true),
('WRL-4', '4 Feet Well Ring Lid', 'WELL RING LIDS', 'Piece', 1200.00, 20, true),
('CP-1', 'Concrete Plate', 'OTHER', 'Piece', 500.00, 50, true);

-- Seed Raw Materials
INSERT INTO raw_materials (code, name, unit, minimum_stock, active) VALUES
('chips', '1/4" Stone Chips', 'Units', 15, true),
('dust', 'Stone Dust', 'Units', 12, true),
('cement', 'Cement', 'Packages', 20, true);

-- Seed Default Settings
INSERT INTO company_settings (id, company_name, company_address, company_phone, company_email, invoice_prefix, default_transport_charge, footer_message) VALUES
(1, 'Sri Murugan Hallow Bricks & Concrete Products', 'SF No. 124/2, Bypass Road, Namakkal, Tamil Nadu, 637001', '+91 99440 12345', 'info@muruganhallowbricks.com', 'INV-', 0.00, 'Thank you for your business. Quality is our identity.');

-- Seed Suppliers
INSERT INTO suppliers (name, phone, address, active) VALUES
('Coimbatore Stone Chips Supplier', '9944123123', 'Coimbatore Quarry Area', true),
('Namakkal Cement Agency', '9944321321', 'Namakkal bypass', true);

-- Seed Customers
INSERT INTO customers (name, phone, address, notes, active) VALUES
('ABC Constructions', '9876543201', '12, Bypass Road, Coimbatore', 'Key account for blocks', true),
('XYZ Builders', '9876543202', '45, Trichy Main Road, Salem', 'Regular contractor', true),
('Kumar Construction', '9876543203', '88, Salem Road, Namakkal', 'Prefers plates', true),
('Sri Murugan Constructions', '9876543204', '7A, NH-44, Karur', 'Karur dealer', true);

-- Initial Stocks seeding via Opening stock transaction
INSERT INTO raw_material_transactions (material_id, transaction_type, quantity, reference, date, notes) VALUES
(1, 'OPENING_STOCK', 125.00, 'INIT', '2026-08-20', 'Opening Chips Stock'),
(2, 'OPENING_STOCK', 95.00, 'INIT', '2026-08-20', 'Opening Dust Stock'),
(3, 'OPENING_STOCK', 150.00, 'INIT', '2026-08-20', 'Opening Cement Stock');

INSERT INTO product_stock_transactions (product_id, transaction_type, quantity, reference, date, notes) VALUES
(1, 'OPENING_STOCK', 15500, 'INIT', '2026-08-20', 'Opening 4" Stock'),
(2, 'OPENING_STOCK', 10500, 'INIT', '2026-08-20', 'Opening 6" Stock'),
(3, 'OPENING_STOCK', 8200, 'INIT', '2026-08-20', 'Opening 8" Stock'),
(4, 'OPENING_STOCK', 250, 'INIT', '2026-08-20', 'Opening 3ft Stock'),
(5, 'OPENING_STOCK', 180, 'INIT', '2026-08-20', 'Opening 4ft Stock'),
(6, 'OPENING_STOCK', 220, 'INIT', '2026-08-20', 'Opening 3ft Lid Stock'),
(7, 'OPENING_STOCK', 150, 'INIT', '2026-08-20', 'Opening 4ft Lid Stock'),
(8, 'OPENING_STOCK', 500, 'INIT', '2026-08-20', 'Opening Plate Stock');
