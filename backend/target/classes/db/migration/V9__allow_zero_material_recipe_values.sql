ALTER TABLE production_recipes
    DROP CHECK chk_recipe_cement_positive;

ALTER TABLE production_recipes
    ADD CONSTRAINT chk_recipe_cement_nonnegative CHECK (cement_quantity_per_pack >= 0);
