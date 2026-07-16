-- Delivery workflow fields + per-item notes. Additive only. PascalCase tables.

ALTER TABLE `OrderItem` ADD COLUMN `note` VARCHAR(191) NULL;

ALTER TABLE `Order`
    ADD COLUMN `deliveryAddress` TEXT NULL,
    ADD COLUMN `deliveryLandmark` VARCHAR(191) NULL,
    ADD COLUMN `deliveryInstructions` TEXT NULL,
    ADD COLUMN `deliveryFee` DECIMAL(10, 2) NULL,
    ADD COLUMN `deliveryStatus` ENUM('AWAITING_RIDER', 'FEE_PROPOSED', 'FEE_APPROVED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED') NULL,
    ADD COLUMN `riderName` VARCHAR(191) NULL;

CREATE INDEX `Order_deliveryStatus_idx` ON `Order`(`deliveryStatus`);
