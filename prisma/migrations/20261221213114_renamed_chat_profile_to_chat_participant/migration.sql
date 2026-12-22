/*
  Warnings:

  - You are about to drop the `chatProfile` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "chatProfile" DROP CONSTRAINT "chatProfile_conversationId_fkey";

-- DropForeignKey
ALTER TABLE "chatProfile" DROP CONSTRAINT "chatProfile_profileId_fkey";

-- DropTable
DROP TABLE "chatProfile";

-- CreateTable
CREATE TABLE "chatParticipant" (
    "id" SERIAL NOT NULL,
    "conversationId" INTEGER NOT NULL,
    "profileId" INTEGER NOT NULL,
    "lastAccessed" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unread" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "chatParticipant_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "chatParticipant" ADD CONSTRAINT "chatParticipant_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chatParticipant" ADD CONSTRAINT "chatParticipant_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
