-- User: timezone + reminder times
ALTER TABLE `User`
    ADD COLUMN `timezone` VARCHAR(191) NOT NULL DEFAULT 'UTC',
    ADD COLUMN `morningReminder` VARCHAR(191) NULL,
    ADD COLUMN `nightReminder` VARCHAR(191) NULL;

-- Product: ingredients, actives, opened / expiry dates, archiving
ALTER TABLE `Product`
    ADD COLUMN `ingredients` TEXT NULL,
    ADD COLUMN `actives` JSON NULL,
    ADD COLUMN `openedAt` DATE NULL,
    ADD COLUMN `paoMonths` INTEGER NULL,
    ADD COLUMN `expiresAt` DATE NULL,
    ADD COLUMN `archivedAt` DATETIME(3) NULL;

-- DailyLog: skin journal
ALTER TABLE `DailyLog`
    ADD COLUMN `skinRating` INTEGER NULL,
    ADD COLUMN `mood` INTEGER NULL,
    ADD COLUMN `stress` INTEGER NULL,
    ADD COLUMN `sleepHours` DOUBLE NULL,
    ADD COLUMN `waterGlasses` INTEGER NULL,
    ADD COLUMN `concerns` JSON NULL;

-- DailyLogItem: allow long step notes (routine instructions allow 500 chars) + skipped flag
ALTER TABLE `DailyLogItem`
    MODIFY `plannedNote` TEXT NULL,
    ADD COLUMN `skipped` BOOLEAN NOT NULL DEFAULT false;

-- ProgressPhoto
CREATE TABLE `ProgressPhoto` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `angle` ENUM('FRONT', 'LEFT', 'RIGHT', 'OTHER') NOT NULL DEFAULT 'FRONT',
    `filePath` VARCHAR(191) NOT NULL,
    `note` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ProgressPhoto_userId_date_idx`(`userId`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ProgressPhoto` ADD CONSTRAINT `ProgressPhoto_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
