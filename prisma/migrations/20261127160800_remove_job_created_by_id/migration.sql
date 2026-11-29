-- AlterTable
ALTER TABLE "Job" DROP CONSTRAINT "Job_createdById_fkey";

-- DropIndex
DROP INDEX "Job_createdById_idx";

-- AlterTable
ALTER TABLE "Job" DROP COLUMN "createdById";
