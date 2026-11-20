-- DropForeignKey
ALTER TABLE "gg_audit_logs" DROP CONSTRAINT "gg_audit_logs_actor_user_id_fkey";

-- AlterTable
ALTER TABLE "gg_audit_logs" ADD COLUMN     "actor_email" TEXT,
ALTER COLUMN "actor_user_id" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "gg_audit_logs" ADD CONSTRAINT "gg_audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "gg_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
