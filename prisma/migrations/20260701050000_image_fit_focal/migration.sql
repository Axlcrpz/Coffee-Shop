-- Admin-controlled image display: fit (contain/cover) + focal point.
-- Additive only. PascalCase table for Linux MySQL.

ALTER TABLE `Image`
    ADD COLUMN `fit` ENUM('CONTAIN', 'COVER') NOT NULL DEFAULT 'CONTAIN',
    ADD COLUMN `focalX` DOUBLE NOT NULL DEFAULT 0.5,
    ADD COLUMN `focalY` DOUBLE NOT NULL DEFAULT 0.5;
