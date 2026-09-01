-- V12: Reset all production data for fresh deployment
-- Clears transactional business data only
-- KEEPS: Users, roles, products, raw materials, master data

SET FOREIGN_KEY_CHECKS=0;

-- Clear transactional data ONLY (NOT users)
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

SET FOREIGN_KEY_CHECKS=1;
