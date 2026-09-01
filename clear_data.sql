-- Direct Database Clear Script
-- Clears all transactional data while keeping master data
-- Execute with: mysql -u root -p2907 hallowbricks < clear_data.sql

-- DISABLE FOREIGN KEYS TEMPORARILY
SET FOREIGN_KEY_CHECKS=0;

-- Clear all transactional data (in correct order for foreign keys)
TRUNCATE TABLE audit_logs;
TRUNCATE TABLE production_material_usage;
TRUNCATE TABLE production_recipes;
TRUNCATE TABLE product_recipe_lines;
TRUNCATE TABLE production;
TRUNCATE TABLE sale_items;
TRUNCATE TABLE sales;
TRUNCATE TABLE purchase_items;
TRUNCATE TABLE purchases;
TRUNCATE TABLE product_stock_transactions;
TRUNCATE TABLE raw_material_transactions;
TRUNCATE TABLE expenses;
TRUNCATE TABLE expense_categories;
TRUNCATE TABLE customers;
TRUNCATE TABLE suppliers;

-- RE-ENABLE FOREIGN KEYS
SET FOREIGN_KEY_CHECKS=1;

-- Verify tables are empty
SELECT 'sales' as table_name, COUNT(*) as count FROM sales
UNION ALL SELECT 'purchases', COUNT(*) FROM purchases
UNION ALL SELECT 'sale_items', COUNT(*) FROM sale_items
UNION ALL SELECT 'purchase_items', COUNT(*) FROM purchase_items
UNION ALL SELECT 'customers', COUNT(*) FROM customers
UNION ALL SELECT 'suppliers', COUNT(*) FROM suppliers
UNION ALL SELECT 'expenses', COUNT(*) FROM expenses
UNION ALL SELECT 'production', COUNT(*) FROM production
UNION ALL SELECT 'products (should have data)', COUNT(*) FROM products
UNION ALL SELECT 'raw_materials (should have data)', COUNT(*) FROM raw_materials;
