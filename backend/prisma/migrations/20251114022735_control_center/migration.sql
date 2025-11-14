/*
  Warnings:

  - You are about to drop the column `entity` on the `AdminLog` table. All the data in the column will be lost.
  - You are about to drop the `WithdrawalRequest` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "JackpotScope" AS ENUM ('per_slot', 'global');

-- CreateEnum
CREATE TYPE "FinanceRequestType" AS ENUM ('deposit', 'withdrawal');

-- CreateEnum
CREATE TYPE "FinanceRequestStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "ApprovalStage" AS ENUM ('none', 'stage_one', 'stage_two');

-- DropForeignKey
ALTER TABLE "WithdrawalRequest" DROP CONSTRAINT "WithdrawalRequest_user_id_fkey";

-- AlterTable
ALTER TABLE "AdminLog" DROP COLUMN "entity",
ADD COLUMN     "after_state" JSONB,
ADD COLUMN     "before_state" JSONB,
ADD COLUMN     "entity_type" TEXT,
ADD COLUMN     "ip_address" TEXT;

-- AlterTable
ALTER TABLE "LotteryDraw" ADD COLUMN     "executed_by" INTEGER,
ADD COLUMN     "jackpot_pool_id" INTEGER,
ADD COLUMN     "published_at" TIMESTAMP(3),
ADD COLUMN     "published_by" INTEGER;

-- AlterTable
ALTER TABLE "SlotGame" ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'USD',
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "updated_by" INTEGER;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "status_changed_at" TIMESTAMP(3),
ADD COLUMN     "status_changed_by" INTEGER,
ADD COLUMN     "status_reason" TEXT;

-- DropTable
DROP TABLE "WithdrawalRequest";

-- DropEnum
DROP TYPE "WithdrawalStatus";

-- CreateTable
CREATE TABLE "SlotGameVersion" (
    "id" SERIAL NOT NULL,
    "slot_game_id" INTEGER NOT NULL,
    "rtp_percentage" DECIMAL(5,2) NOT NULL,
    "min_bet" DECIMAL(10,2) NOT NULL,
    "max_bet" DECIMAL(10,2) NOT NULL,
    "change_reason" TEXT,
    "changed_by" INTEGER NOT NULL,
    "changed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SlotGameVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JackpotPool" (
    "id" SERIAL NOT NULL,
    "slot_game_id" INTEGER,
    "scope" "JackpotScope" NOT NULL DEFAULT 'per_slot',
    "name" TEXT NOT NULL,
    "current_amount" DECIMAL(15,2) NOT NULL,
    "base_amount" DECIMAL(15,2) NOT NULL,
    "cap_amount" DECIMAL(15,2),
    "increment_rule" JSONB,
    "last_reset_at" TIMESTAMP(3),
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JackpotPool_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LotteryResult" (
    "id" SERIAL NOT NULL,
    "draw_id" INTEGER NOT NULL,
    "numbers" JSONB NOT NULL,
    "rng_seed" TEXT,
    "payout_summary" JSONB,
    "auto_payout" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" TIMESTAMP(3),

    CONSTRAINT "LotteryResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceRequest" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "type" "FinanceRequestType" NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "method" TEXT NOT NULL,
    "reference_id" TEXT,
    "proof_url" TEXT,
    "transaction_id" INTEGER,
    "status" "FinanceRequestStatus" NOT NULL DEFAULT 'pending',
    "approval_stage" "ApprovalStage" NOT NULL DEFAULT 'none',
    "required_approvals" INTEGER NOT NULL DEFAULT 1,
    "threshold_amount" DECIMAL(15,2),
    "first_approver_id" INTEGER,
    "second_approver_id" INTEGER,
    "review_note" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SlotGameVersion_slot_game_id_idx" ON "SlotGameVersion"("slot_game_id");

-- CreateIndex
CREATE INDEX "JackpotPool_slot_game_id_idx" ON "JackpotPool"("slot_game_id");

-- CreateIndex
CREATE INDEX "JackpotPool_scope_idx" ON "JackpotPool"("scope");

-- CreateIndex
CREATE UNIQUE INDEX "LotteryResult_draw_id_key" ON "LotteryResult"("draw_id");

-- CreateIndex
CREATE INDEX "FinanceRequest_user_id_idx" ON "FinanceRequest"("user_id");

-- CreateIndex
CREATE INDEX "FinanceRequest_status_idx" ON "FinanceRequest"("status");

-- CreateIndex
CREATE INDEX "FinanceRequest_type_idx" ON "FinanceRequest"("type");

-- CreateIndex
CREATE INDEX "LotteryDraw_jackpot_pool_id_idx" ON "LotteryDraw"("jackpot_pool_id");

-- AddForeignKey
ALTER TABLE "SlotGameVersion" ADD CONSTRAINT "SlotGameVersion_slot_game_id_fkey" FOREIGN KEY ("slot_game_id") REFERENCES "SlotGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JackpotPool" ADD CONSTRAINT "JackpotPool_slot_game_id_fkey" FOREIGN KEY ("slot_game_id") REFERENCES "SlotGame"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LotteryDraw" ADD CONSTRAINT "LotteryDraw_jackpot_pool_id_fkey" FOREIGN KEY ("jackpot_pool_id") REFERENCES "JackpotPool"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LotteryResult" ADD CONSTRAINT "LotteryResult_draw_id_fkey" FOREIGN KEY ("draw_id") REFERENCES "LotteryDraw"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceRequest" ADD CONSTRAINT "FinanceRequest_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinanceRequest" ADD CONSTRAINT "FinanceRequest_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;
