-- AlterTable
ALTER TABLE "incidents" ADD COLUMN     "affected_endpoints" TEXT[],
ADD COLUMN     "error_rate" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "event_type_counts" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "mttr_minutes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "recommendation" TEXT NOT NULL DEFAULT '';
