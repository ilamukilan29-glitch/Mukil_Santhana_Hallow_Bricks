-- Add the missing Hollow Block master product and normalized recipe without replacing existing data.
INSERT INTO products (product_code, name, category, unit, selling_price, minimum_stock, active)
SELECT 'HB-1', 'Hollow Block', 'HOLLOW BLOCKS', 'Piece', 0.00, 500, TRUE
WHERE NOT EXISTS (SELECT 1 FROM products WHERE product_code = 'HB-1');

-- Recipe quantities are normalized to one cement pack. Hollow batch output is one
-- production unit per cement-pack basis because no separate block yield was defined.
INSERT INTO production_recipes
(product_id, blocks_per_cement_pack, cement_quantity_per_pack, cement_unit,
 stone_chips_per_pack, stone_chips_unit, stone_dust_per_pack, stone_dust_unit, active)
SELECT p.id, 1.0000, 1.000000, 'Pack', 0.200000, 'Unit', 0.100000, 'Unit', TRUE
FROM products p
WHERE p.product_code = 'HB-1'
  AND NOT EXISTS (
      SELECT 1 FROM production_recipes r WHERE r.product_id = p.id
  );

-- Requested operating minimums: cement 2 packs, chips and dust 1 unit each.
UPDATE raw_materials SET minimum_stock = 2 WHERE code = 'cement';
UPDATE raw_materials SET minimum_stock = 1 WHERE code IN ('chips', 'dust');
