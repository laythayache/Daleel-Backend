-- AlterTable: Add missing columns to channels
ALTER TABLE "channels" ADD COLUMN IF NOT EXISTS "political_orientation" TEXT NOT NULL DEFAULT '';
ALTER TABLE "channels" ADD COLUMN IF NOT EXISTS "description" TEXT NOT NULL DEFAULT '';

-- AlterTable: Add missing columns to items
ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "political_orientation" TEXT NOT NULL DEFAULT '';
ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "sentiment" TEXT;
ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "entities" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "items" ADD COLUMN IF NOT EXISTS "is_warning" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable: warning_alerts
CREATE TABLE IF NOT EXISTS "warning_alerts" (
    "id" SERIAL NOT NULL,
    "item_id" INTEGER NOT NULL,
    "region_name" TEXT NOT NULL,
    "region_code" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "warning_type" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "warning_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "warning_alerts_item_id_key" ON "warning_alerts"("item_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warning_alerts_is_active_warning_type_idx" ON "warning_alerts"("is_active", "warning_type");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "warning_alerts_region_name_idx" ON "warning_alerts"("region_name");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "items_status_is_warning_idx" ON "items"("status", "is_warning");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "items_status_political_orientation_idx" ON "items"("status", "political_orientation");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "items_status_source_name_idx" ON "items"("status", "source_name");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'warning_alerts_item_id_fkey'
  ) THEN
    ALTER TABLE "warning_alerts" ADD CONSTRAINT "warning_alerts_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
