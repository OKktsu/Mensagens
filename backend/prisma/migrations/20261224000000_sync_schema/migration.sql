-- Colunas e tabelas que existiam no schema.prisma sem migration. Pode rodar em um banco que ja as tenha.
-- AlterTable
ALTER TABLE "conversation_members" ADD COLUMN IF NOT EXISTS "last_read_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "conversations" ADD COLUMN IF NOT EXISTS "pinned_message_id" TEXT,
ADD COLUMN IF NOT EXISTS "title" TEXT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "messages" ADD COLUMN IF NOT EXISTS "duration" INTEGER,
ADD COLUMN IF NOT EXISTS "expires_at" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "file_name" TEXT,
ADD COLUMN IF NOT EXISTS "file_size" INTEGER,
ADD COLUMN IF NOT EXISTS "file_url" TEXT,
ADD COLUMN IF NOT EXISTS "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "is_edited" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "is_forwarded" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "reply_to_id" TEXT,
ADD COLUMN IF NOT EXISTS "ttl" INTEGER,
ADD COLUMN IF NOT EXISTS "type" TEXT NOT NULL DEFAULT 'text',
ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "avatar_url" TEXT,
ADD COLUMN IF NOT EXISTS "banner_color" TEXT DEFAULT '#5865F2',
ADD COLUMN IF NOT EXISTS "banner_url" TEXT,
ADD COLUMN IF NOT EXISTS "bio" TEXT,
ADD COLUMN IF NOT EXISTS "custom_status" TEXT,
ADD COLUMN IF NOT EXISTS "status_emoji" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "message_reactions" (
    "id" TEXT NOT NULL,
    "emoji" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "message_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_reactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "starred_messages" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "message_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "starred_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "calls" (
    "id" TEXT NOT NULL,
    "caller_id" TEXT NOT NULL,
    "receiver_id" TEXT NOT NULL,
    "conversation_id" TEXT,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "duration" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMP(3),

    CONSTRAINT "calls_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "message_reactions_user_id_message_id_emoji_key" ON "message_reactions"("user_id", "message_id", "emoji");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "starred_messages_user_id_message_id_key" ON "starred_messages"("user_id", "message_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "messages_conversation_id_created_at_idx" ON "messages"("conversation_id", "created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "messages_conversation_id_id_idx" ON "messages"("conversation_id", "id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "messages_expires_at_idx" ON "messages"("expires_at");

-- AddForeignKey
ALTER TABLE "conversations" DROP CONSTRAINT IF EXISTS "conversations_pinned_message_id_fkey";
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_pinned_message_id_fkey" FOREIGN KEY ("pinned_message_id") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" DROP CONSTRAINT IF EXISTS "messages_reply_to_id_fkey";
ALTER TABLE "messages" ADD CONSTRAINT "messages_reply_to_id_fkey" FOREIGN KEY ("reply_to_id") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_reactions" DROP CONSTRAINT IF EXISTS "message_reactions_user_id_fkey";
ALTER TABLE "message_reactions" ADD CONSTRAINT "message_reactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_reactions" DROP CONSTRAINT IF EXISTS "message_reactions_message_id_fkey";
ALTER TABLE "message_reactions" ADD CONSTRAINT "message_reactions_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "starred_messages" DROP CONSTRAINT IF EXISTS "starred_messages_user_id_fkey";
ALTER TABLE "starred_messages" ADD CONSTRAINT "starred_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "starred_messages" DROP CONSTRAINT IF EXISTS "starred_messages_message_id_fkey";
ALTER TABLE "starred_messages" ADD CONSTRAINT "starred_messages_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calls" DROP CONSTRAINT IF EXISTS "calls_caller_id_fkey";
ALTER TABLE "calls" ADD CONSTRAINT "calls_caller_id_fkey" FOREIGN KEY ("caller_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calls" DROP CONSTRAINT IF EXISTS "calls_receiver_id_fkey";
ALTER TABLE "calls" ADD CONSTRAINT "calls_receiver_id_fkey" FOREIGN KEY ("receiver_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calls" DROP CONSTRAINT IF EXISTS "calls_conversation_id_fkey";
ALTER TABLE "calls" ADD CONSTRAINT "calls_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
