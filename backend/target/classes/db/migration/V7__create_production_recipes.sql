CREATE TABLE production_recipes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    blocks_per_cement_pack DECIMAL(12,4) NOT NULL,
    cement_quantity_per_pack DECIMAL(12,6) NOT NULL,
    cement_unit VARCHAR(30) NOT NULL,
    stone_chips_per_pack DECIMAL(12,6) NOT NULL,
    stone_chips_unit VARCHAR(30) NOT NULL,
    stone_dust_per_pack DECIMAL(12,6) NOT NULL,
    stone_dust_unit VARCHAR(30) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_production_recipe_product UNIQUE (product_id),
    CONSTRAINT fk_production_recipe_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT chk_recipe_blocks_positive CHECK (blocks_per_cement_pack > 0),
    CONSTRAINT chk_recipe_cement_positive CHECK (cement_quantity_per_pack > 0),
    CONSTRAINT chk_recipe_chips_nonnegative CHECK (stone_chips_per_pack >= 0),
    CONSTRAINT chk_recipe_dust_nonnegative CHECK (stone_dust_per_pack >= 0)
);

INSERT INTO production_recipes
(product_id, blocks_per_cement_pack, cement_quantity_per_pack, cement_unit,
 stone_chips_per_pack, stone_chips_unit, stone_dust_per_pack, stone_dust_unit, active)
SELECT id, 88.0000, 1.000000, 'Packages', 0.200000, 'Units', 0.100000, 'Units', TRUE
FROM products WHERE product_code = 'SB-4';

INSERT INTO production_recipes
(product_id, blocks_per_cement_pack, cement_quantity_per_pack, cement_unit,
 stone_chips_per_pack, stone_chips_unit, stone_dust_per_pack, stone_dust_unit, active)
SELECT id, 60.0000, 1.000000, 'Packages', 0.200000, 'Units', 0.100000, 'Units', TRUE
FROM products WHERE product_code = 'SB-6';

INSERT INTO production_recipes
(product_id, blocks_per_cement_pack, cement_quantity_per_pack, cement_unit,
 stone_chips_per_pack, stone_chips_unit, stone_dust_per_pack, stone_dust_unit, active)
SELECT id, 50.0000, 1.000000, 'Packages', 0.200000, 'Units', 0.100000, 'Units', TRUE
FROM products WHERE product_code = 'SB-8';