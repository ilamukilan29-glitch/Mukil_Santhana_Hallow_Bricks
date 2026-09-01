-- Update Product and Raw Material Minimum Stock Thresholds

-- Update 4", 6", 8" Solid Blocks to 2000
UPDATE products SET minimum_stock = 2000 WHERE product_code = 'SB-4';
UPDATE products SET minimum_stock = 2000 WHERE product_code = 'SB-6';
UPDATE products SET minimum_stock = 2000 WHERE product_code = 'SB-8';

-- Update Well Rings to 20
UPDATE products SET minimum_stock = 20 WHERE product_code = 'WR-3';
UPDATE products SET minimum_stock = 20 WHERE product_code = 'WR-4';

-- Update Well Ring Lids to 20
UPDATE products SET minimum_stock = 20 WHERE product_code = 'WRL-3';
UPDATE products SET minimum_stock = 20 WHERE product_code = 'WRL-4';

-- Update Concrete Plates to 100
UPDATE products SET minimum_stock = 100 WHERE product_code = 'CP-1';

-- Update Raw Materials Minimum Stock
UPDATE raw_materials SET minimum_stock = 3 WHERE code = 'dust';
UPDATE raw_materials SET minimum_stock = 3 WHERE code = 'chips';
UPDATE raw_materials SET minimum_stock = 20 WHERE code = 'cement';
