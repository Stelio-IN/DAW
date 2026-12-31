-- Back up the database and stop application writes before running this file.
-- Run in the intended database. DDL commits implicitly: it cannot be rolled back.
-- Deletes sold items, legacy purchases and promotional sales for the product.
-- Shared colors, sizes, campaigns, orders and payments remain; totals are unchanged.
DROP PROCEDURE IF EXISTS migrate_product_delete_cascade;
DELIMITER $$
CREATE PROCEDURE migrate_product_delete_cascade()
BEGIN
  DECLARE finished BOOLEAN DEFAULT FALSE;
  DECLARE child_table VARCHAR(64);
  DECLARE child_column VARCHAR(64);
  DECLARE parent_table VARCHAR(64);
  DECLARE parent_column VARCHAR(64);
  DECLARE delete_rule VARCHAR(10);
  DECLARE constraint_name VARCHAR(64);
  DECLARE existing_name VARCHAR(64);
  DECLARE error_message VARCHAR(128);
  DECLARE edges CURSOR FOR
    SELECT child_name, child_key, parent_name, parent_key, removal_rule, fk_name
    FROM product_cascade_edges ORDER BY sequence_id;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET finished = TRUE;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    DROP TEMPORARY TABLE IF EXISTS product_cascade_edges;
    RESIGNAL;
  END;

  DROP TEMPORARY TABLE IF EXISTS product_cascade_edges;
  CREATE TEMPORARY TABLE product_cascade_edges (
    sequence_id INT PRIMARY KEY,
    child_name VARCHAR(64), child_key VARCHAR(64),
    parent_name VARCHAR(64), parent_key VARCHAR(64),
    removal_rule VARCHAR(10), fk_name VARCHAR(64)
  );
  INSERT INTO product_cascade_edges VALUES
    (1, 'productcolors', 'product_id', 'products', 'product_id', 'CASCADE', 'fk_catalog_color_product'),
    (2, 'product_color_sizes', 'product_color_id', 'productcolors', 'product_color_id', 'CASCADE', 'fk_catalog_size_color'),
    (3, 'productimages', 'product_color_id', 'productcolors', 'product_color_id', 'CASCADE', 'fk_catalog_image_color'),
    (4, 'productimages', 'product_color_size_id', 'product_color_sizes', 'product_color_size_id', 'CASCADE', 'fk_catalog_image_size'),
    (5, 'productsizes', 'product_id', 'products', 'product_id', 'CASCADE', 'fk_catalog_legacy_size_product'),
    (6, 'product_promotions', 'product_id', 'products', 'product_id', 'CASCADE', 'fk_catalog_promo_product'),
    (7, 'product_promotions', 'product_color_id', 'productcolors', 'product_color_id', 'CASCADE', 'fk_catalog_promo_color'),
    (8, 'product_promotions', 'product_color_size_id', 'product_color_sizes', 'product_color_size_id', 'CASCADE', 'fk_catalog_promo_size'),
    (9, 'reviews', 'product_id', 'products', 'product_id', 'CASCADE', 'fk_catalog_review_product'),
    (10, 'wishlists', 'product_id', 'products', 'product_id', 'CASCADE', 'fk_catalog_wishlist_product'),
    (11, 'price_history', 'product_color_size_id', 'product_color_sizes', 'product_color_size_id', 'CASCADE', 'fk_catalog_price_size'),
    (12, 'orderitems', 'product_id', 'products', 'product_id', 'CASCADE', 'fk_history_order_product'),
    (13, 'orderitems', 'product_color_size_id', 'product_color_sizes', 'product_color_size_id', 'CASCADE', 'fk_history_order_size'),
    (14, 'compras', 'produto_id', 'products', 'product_id', 'CASCADE', 'fk_history_purchase_product'),
    (15, 'promotion_sales', 'product_id', 'products', 'product_id', 'CASCADE', 'fk_history_sale_product'),
    (16, 'promotion_sales', 'product_color_id', 'productcolors', 'product_color_id', 'CASCADE', 'fk_history_sale_color'),
    (17, 'promotion_sales', 'product_color_size_id', 'product_color_sizes', 'product_color_size_id', 'CASCADE', 'fk_history_sale_size');

  -- Validate every relationship before making persistent schema changes.
  OPEN edges;
  validation_loop: LOOP
    FETCH edges INTO child_table, child_column, parent_table, parent_column, delete_rule, constraint_name;
    IF finished THEN LEAVE validation_loop; END IF;
    SET @cascade_sql = CONCAT(
      'SELECT COUNT(*) INTO @cascade_orphans FROM `', child_table, '` c LEFT JOIN `',
      parent_table, '` p ON p.`', parent_column, '` = c.`', child_column,
      '` WHERE c.`', child_column, '` IS NOT NULL AND p.`', parent_column, '` IS NULL'
    );
    PREPARE cascade_statement FROM @cascade_sql;
    EXECUTE cascade_statement;
    DEALLOCATE PREPARE cascade_statement;
    IF @cascade_orphans > 0 THEN
      SET error_message = CONCAT('Orphan references in ', child_table, '.', child_column, '. Repair them before migration.');
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = error_message;
    END IF;
  END LOOP;
  CLOSE edges;

  -- MyISAM does not enforce foreign keys; all participating tables need InnoDB.
  ALTER TABLE products ENGINE = InnoDB;
  ALTER TABLE productcolors ENGINE = InnoDB;
  ALTER TABLE product_color_sizes ENGINE = InnoDB;
  ALTER TABLE productimages ENGINE = InnoDB;
  ALTER TABLE productsizes ENGINE = InnoDB;
  ALTER TABLE product_promotions ENGINE = InnoDB;
  ALTER TABLE reviews ENGINE = InnoDB;
  ALTER TABLE wishlists ENGINE = InnoDB;
  ALTER TABLE price_history ENGINE = InnoDB;
  ALTER TABLE orderitems ENGINE = InnoDB;
  ALTER TABLE compras ENGINE = InnoDB;
  ALTER TABLE promotion_sales ENGINE = InnoDB;

  SET finished = FALSE;
  OPEN edges;
  migration_loop: LOOP
    FETCH edges INTO child_table, child_column, parent_table, parent_column, delete_rule, constraint_name;
    IF finished THEN LEAVE migration_loop; END IF;
    -- Replace every FK on this column, including duplicate legacy constraints.
    replacement_loop: LOOP
      SELECT MIN(k.CONSTRAINT_NAME) INTO existing_name
      FROM information_schema.KEY_COLUMN_USAGE k
      WHERE k.CONSTRAINT_SCHEMA = DATABASE()
        AND k.TABLE_NAME = child_table AND k.COLUMN_NAME = child_column
        AND k.REFERENCED_TABLE_NAME IS NOT NULL;
      IF existing_name IS NULL THEN LEAVE replacement_loop; END IF;
      SET @cascade_sql = CONCAT('ALTER TABLE `', child_table, '` DROP FOREIGN KEY `', existing_name, '`');
      PREPARE cascade_statement FROM @cascade_sql;
      EXECUTE cascade_statement;
      DEALLOCATE PREPARE cascade_statement;
    END LOOP;
    SET @cascade_sql = CONCAT(
      'ALTER TABLE `', child_table, '` ADD CONSTRAINT `', constraint_name,
      '` FOREIGN KEY (`', child_column, '`) REFERENCES `', parent_table,
      '` (`', parent_column, '`) ON DELETE ', delete_rule, ' ON UPDATE CASCADE'
    );
    PREPARE cascade_statement FROM @cascade_sql;
    EXECUTE cascade_statement;
    DEALLOCATE PREPARE cascade_statement;
  END LOOP;
  CLOSE edges;
  DROP TEMPORARY TABLE product_cascade_edges;
END$$
DELIMITER ;
CALL migrate_product_delete_cascade();
DROP PROCEDURE migrate_product_delete_cascade;
