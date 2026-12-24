import { Prisma } from "@prisma/client";
import { prisma } from "../database/prisma.js";

const ACCENTED = "áàâãäéèêëíìîïóòôõöúùûüçñ";
const PLAIN = "aaaaaeeeeiiiiooooouuuucn";

/** Compara sem diferenciar maiúsculas nem acentos ("transito" acha "trânsito"). */
function matches(column: string, query: string) {
  const plain = query.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const pattern = `%${plain.replace(/[\\%_]/g, "\\$&")}%`;
  return Prisma.sql`translate(lower(${Prisma.raw(column)}), ${ACCENTED}, ${PLAIN}) LIKE ${pattern}`;
}

export async function findUserIds(query: string) {
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT u.id FROM users u
    WHERE ${matches("u.name", query)} OR ${matches("u.email", query)}
    ORDER BY u.name LIMIT 50`;
  return rows.map((row) => row.id);
}

export async function findMessageIds(userId: string, query: string, conversationId?: string) {
  const inConversation = conversationId
    ? Prisma.sql`AND m.conversation_id = ${conversationId}`
    : Prisma.empty;
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT m.id FROM messages m
    JOIN conversation_members cm ON cm.conversation_id = m.conversation_id AND cm.user_id = ${userId}
    WHERE m.is_deleted = false ${inConversation}
      AND (${matches("m.content", query)} OR ${matches("coalesce(m.file_name, '')", query)})
    ORDER BY m.created_at DESC LIMIT 500`;
  return rows.map((row) => row.id);
}

export async function findConversationIds(userId: string, query: string) {
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT DISTINCT c.id FROM conversations c
    JOIN conversation_members mine ON mine.conversation_id = c.id AND mine.user_id = ${userId}
    JOIN conversation_members cm ON cm.conversation_id = c.id
    JOIN users u ON u.id = cm.user_id
    WHERE ${matches("coalesce(c.title, '')", query)}
      OR (u.id <> ${userId} AND ${matches("u.name", query)})`;
  return rows.map((row) => row.id);
}
