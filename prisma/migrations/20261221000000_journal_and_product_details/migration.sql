-- AlterTable
ALTER TABLE `User` ADD COLUMN `timezone` VARCHAR(191) NOT NULL DEFAULT 'UTC';

-- AlterTable
ALTER TABLE `Product` ADD COLUMN `keyIngredients` TEXT NULL,
    ADD COLUMN `openedAt` DATETIME(3) NULL,
    ADD COLUMN `paoMonths` INTEGER NULL,
    ADD COLUMN `price` DOUBLE NULL,
    ADD COLUMN `rating` INTEGER NULL,
    ADD COLUMN `isFavorite` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `runningLow` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `recommendation` ENUM('RECOMMENDED', 'NOT_RECOMMENDED', 'UNSURE') NULL,
    ADD COLUMN `recommendationNote` TEXT NULL,
    ADD COLUMN `frequencyPerWeek` INTEGER NULL,
    ADD COLUMN `asNeeded` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `amountPerUse` VARCHAR(191) NULL,
    ADD COLUMN `howToUse` TEXT NULL;

-- AlterTable
ALTER TABLE `DailyLog` ADD COLUMN `skinRating` INTEGER NULL,
    ADD COLUMN `stressLevel` INTEGER NULL,
    ADD COLUMN `sleepHours` DOUBLE NULL,
    ADD COLUMN `waterGlasses` INTEGER NULL,
    ADD COLUMN `concerns` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `ProgressMedia` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `kind` ENUM('PHOTO', 'VIDEO') NOT NULL DEFAULT 'PHOTO',
    `url` VARCHAR(191) NOT NULL,
    `caption` VARCHAR(191) NULL,
    `area` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ProgressMedia_userId_date_idx`(`userId`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductNote` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `body` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ProductNote_productId_date_idx`(`productId`, `date`),
    INDEX `ProductNote_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ProgressMedia` ADD CONSTRAINT `ProgressMedia_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductNote` ADD CONSTRAINT `ProductNote_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductNote` ADD CONSTRAINT `ProductNote_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
