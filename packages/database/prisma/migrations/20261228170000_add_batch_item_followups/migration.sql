-- CreateTable
CREATE TABLE "batch_item_followups" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_by_user_id" TEXT NOT NULL,

    CONSTRAINT "batch_item_followups_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "batch_item_followups_organization_id_client_id_year_month_key" ON "batch_item_followups"("organization_id", "client_id", "year", "month");

-- CreateIndex
CREATE INDEX "batch_item_followups_organization_id_year_month_idx" ON "batch_item_followups"("organization_id", "year", "month");

-- AddForeignKey
ALTER TABLE "batch_item_followups" ADD CONSTRAINT "batch_item_followups_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batch_item_followups" ADD CONSTRAINT "batch_item_followups_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batch_item_followups" ADD CONSTRAINT "batch_item_followups_sent_by_user_id_fkey" FOREIGN KEY ("sent_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
