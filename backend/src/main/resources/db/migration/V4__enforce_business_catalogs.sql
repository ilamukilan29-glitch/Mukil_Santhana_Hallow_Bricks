UPDATE products
SET active = FALSE
WHERE product_code NOT IN ('SB-4', 'SB-6', 'SB-8', 'WR-3', 'WR-4', 'WRL-3', 'WRL-4', 'CP-1');

UPDATE raw_materials
SET active = FALSE
WHERE code NOT IN ('chips', 'dust', 'cement');

DELETE FROM expense_categories
WHERE name NOT IN ('Land Rent', 'Electricity Bill', 'Labour Charge');