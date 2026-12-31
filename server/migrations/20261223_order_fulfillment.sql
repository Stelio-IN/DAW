-- Apply once after taking a backup and verifying the target database.
CREATE TABLE IF NOT EXISTS order_fulfillment (
  order_id INT NOT NULL PRIMARY KEY,
  fulfillment_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_fulfillment_history (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  previous_status VARCHAR(20) NOT NULL,
  new_status VARCHAR(20) NOT NULL,
  changed_by INT NOT NULL,
  changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_fulfillment_history_order (order_id, changed_at, id)
) ENGINE=InnoDB;
