-- CreateEnum
CREATE TYPE "payment_method" AS ENUM ('QR', 'PAGAR', 'PAGOMISCUENTAS');

-- CreateTable
CREATE TABLE "clients" (
    "id" TEXT NOT NULL,
    "organization_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "cuit" TEXT NOT NULL,
    "phone" TEXT,
    "preferred_payment_method" "payment_method" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "clients_organization_id_is_active_idx" ON "clients"("organization_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "clients_organization_id_cuit_key" ON "clients"("organization_id", "cuit");

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
