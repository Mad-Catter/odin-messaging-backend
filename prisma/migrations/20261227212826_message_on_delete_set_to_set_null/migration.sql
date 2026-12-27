-- DropForeignKey
ALTER TABLE "Message" DROP CONSTRAINT "Message_profileId_fkey";

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
