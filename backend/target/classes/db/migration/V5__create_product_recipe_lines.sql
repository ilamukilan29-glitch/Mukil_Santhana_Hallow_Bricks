ALTER TABLE raw_material_transactions MODIFY quantity DECIMAL(12,6) NOT NULL;
ALTER TABLE production_material_usage MODIFY quantity DECIMAL(12,6) NOT NULL;

CREATE TABLE product_recipe_lines (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    material_id BIGINT NOT NULL,
    quantity_per_unit DECIMAL(12,6) NOT NULL,
    UNIQUE KEY uq_product_recipe_material (product_id, material_id),
    CONSTRAINT fk_recipe_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_recipe_material FOREIGN KEY (material_id) REFERENCES raw_materials(id)
);

INSERT INTO product_recipe_lines (product_id, material_id, quantity_per_unit)
SELECT p.id, m.id, 0.001000 FROM products p JOIN raw_materials m ON m.code = 'chips' WHERE p.product_code = 'SB-4';
INSERT INTO product_recipe_lines (product_id, material_id, quantity_per_unit)
SELECT p.id, m.id, 0.001000 FROM products p JOIN raw_materials m ON m.code = 'dust' WHERE p.product_code = 'SB-4';
INSERT INTO product_recipe_lines (product_id, material_id, quantity_per_unit)
SELECT p.id, m.id, 0.004000 FROM products p JOIN raw_materials m ON m.code = 'cement' WHERE p.product_code = 'SB-4';
INSERT INTO product_recipe_lines (product_id, material_id, quantity_per_unit)
SELECT p.id, m.id, 0.001500 FROM products p JOIN raw_materials m ON m.code = 'chips' WHERE p.product_code = 'SB-6';
INSERT INTO product_recipe_lines (product_id, material_id, quantity_per_unit)
SELECT p.id, m.id, 0.001500 FROM products p JOIN raw_materials m ON m.code = 'dust' WHERE p.product_code = 'SB-6';
INSERT INTO product_recipe_lines (product_id, material_id, quantity_per_unit)
SELECT p.id, m.id, 0.006000 FROM products p JOIN raw_materials m ON m.code = 'cement' WHERE p.product_code = 'SB-6';
INSERT INTO product_recipe_lines (product_id, material_id, quantity_per_unit)
SELECT p.id, m.id, 0.002000 FROM products p JOIN raw_materials m ON m.code = 'chips' WHERE p.product_code = 'SB-8';
INSERT INTO product_recipe_lines (product_id, material_id, quantity_per_unit)
SELECT p.id, m.id, 0.002000 FROM products p JOIN raw_materials m ON m.code = 'dust' WHERE p.product_code = 'SB-8';
INSERT INTO product_recipe_lines (product_id, material_id, quantity_per_unit)
SELECT p.id, m.id, 0.008000 FROM products p JOIN raw_materials m ON m.code = 'cement' WHERE p.product_code = 'SB-8';