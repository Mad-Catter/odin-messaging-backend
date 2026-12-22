-- DropForeignKey
ALTER TABLE "Message" DROP CONSTRAINT "Message_conversationId_fkey";

-- DropForeignKey
ALTER TABLE "Message" DROP CONSTRAINT "Message_profileId_fkey";

-- DropForeignKey
ALTER TABLE "chatProfile" DROP CONSTRAINT "chatProfile_conversationId_fkey";

-- DropForeignKey
ALTER TABLE "chatProfile" DROP CONSTRAINT "chatProfile_profileId_fkey";

-- AlterTable
ALTER TABLE "Message" ALTER COLUMN "timestamp" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "Profile" ALTER COLUMN "lastOnline" SET DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "chatProfile" ALTER COLUMN "lastAccessed" SET DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "unread" SET DEFAULT 0;

-- AddForeignKey
ALTER TABLE "chatProfile" ADD CONSTRAINT "chatProfile_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chatProfile" ADD CONSTRAINT "chatProfile_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
