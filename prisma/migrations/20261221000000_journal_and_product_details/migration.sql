-- AlterTable
ALTER TABLE `User` ADD COLUMN `timezone` VARCHAR(191) NOT NULL DEFAULT 'UTC';

-- AlterTable
ALTER TABLE `Product` ADD COLUMN `keyIngredients` TEXT NULL,
    ADD COLUMN `openedAt` DATETIME(3) NULL,
    ADD COLUMN `paoMonths` INTEGER NULL,
    ADD COLUMN `price` DOUBLE NULL,
    ADD COLUMN `rating` INTEGER NULL,
    ADD COLUMN `isFavorite` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `runningLow` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `DailyLog` ADD COLUMN `skinRating` INTEGER NULL,
    ADD COLUMN `stressLevel` INTEGER NULL,
    ADD COLUMN `sleepHours` DOUBLE NULL,
    ADD COLUMN `waterGlasses` INTEGER NULL,
    ADD COLUMN `concerns` VARCHAR(191) NULL,
    ADD COLUMN `photoUrl` VARCHAR(191) NULL;
