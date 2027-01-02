-- Back up the jibbitz tables before running this file. Safe to run more than once.
-- MyISAM ignores transactions, so a failed purchase did not restore jibbitz stock.

-- Remove associations that point to jibbitz or groups that no longer exist.
DELETE item FROM jibbitz_group_items item
  LEFT JOIN jibbitz j ON j.jibbitz_id = item.jibbitz_id
  LEFT JOIN jibbitz_groups g ON g.group_id = item.group_id
  WHERE j.jibbitz_id IS NULL OR g.group_id IS NULL;

ALTER TABLE jibbitz_categories ENGINE = InnoDB;
ALTER TABLE jibbitz ENGINE = InnoDB;
ALTER TABLE jibbitz_stock ENGINE = InnoDB;
ALTER TABLE jibbitz_images ENGINE = InnoDB;
ALTER TABLE jibbitz_groups ENGINE = InnoDB;
ALTER TABLE jibbitz_group_items ENGINE = InnoDB;
ALTER TABLE jibbitz_promotions ENGINE = InnoDB;
ALTER TABLE jibbitz_promotion_items ENGINE = InnoDB;
ALTER TABLE jibbitz_promotion_sales ENGINE = InnoDB;
ALTER TABLE jibbitz_order_items ENGINE = InnoDB;
