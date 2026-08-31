INSERT INTO production_recipes
(product_id, blocks_per_cement_pack, cement_quantity_per_pack, cement_unit,
 stone_chips_per_pack, stone_chips_unit, stone_dust_per_pack, stone_dust_unit, active)
SELECT id, 1.0000, 0.000000, 'Units', 0.000000, 'Units', 0.000000, 'Units', TRUE
FROM products WHERE product_code IN ('WR-3', 'WR-4', 'WRL-3', 'WRL-4', 'CP-1')
ON DUPLICATE KEY UPDATE
    blocks_per_cement_pack = VALUES(blocks_per_cement_pack),
    cement_quantity_per_pack = VALUES(cement_quantity_per_pack),
    cement_unit = VALUES(cement_unit),
    stone_chips_per_pack = VALUES(stone_chips_per_pack),
    stone_chips_unit = VALUES(stone_chips_unit),
    stone_dust_per_pack = VALUES(stone_dust_per_pack),
    stone_dust_unit = VALUES(stone_dust_unit),
    active = VALUES(active);
