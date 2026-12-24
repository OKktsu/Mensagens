import { prisma } from "../database/prisma.js";
import { emitConversationsChanged } from "../realtime/socket.js";
import { AppError } from "../utils/app-error.js";

const MAX_TITLE_LENGTH = 60;

/** Devolve quem está no grupo; recusa conversa direta e quem não participa. */
async function getGroupMemberIds(conversationId: string, userId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { directKey: true, members: { select: { userId: true } } },
  });

  const memberIds = conversation?.members.map((member) => member.userId) ?? [];

  if (!memberIds.includes(userId)) {
    throw new AppError("Conversa não encontrada.", 404);
  }

  if (conversation?.directKey) {
    throw new AppError("Isso só funciona em grupos.", 400);
  }

  return memberIds;
}

export async function renameGroup(conversationId: string, userId: string, title: string) {
  const memberIds = await getGroupMemberIds(conversationId, userId);
  const trimmedTitle = title.trim();

  if (!trimmedTitle || trimmedTitle.length > MAX_TITLE_LENGTH) {
    throw new AppError(`O nome do grupo precisa ter de 1 a ${MAX_TITLE_LENGTH} letras.`);
  }

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { title: trimmedTitle },
  });

  emitConversationsChanged(memberIds);
}

export async function addGroupMembers(conversationId: string, userId: string, participantIds: string[]) {
  const memberIds = await getGroupMemberIds(conversationId, userId);
  const newIds = [...new Set(participantIds)].filter((id) => !memberIds.includes(id));

  if (newIds.length === 0) {
    throw new AppError("Escolha pelo menos uma pessoa que ainda não está no grupo.");
  }

  const friendCount = await prisma.friendship.count({
    where: { userId, friendId: { in: newIds } },
  });

  if (friendCount !== newIds.length) {
    throw new AppError("Grupos só podem incluir usuários da sua lista de amigos.", 403);
  }

  await prisma.conversationMember.createMany({
    data: newIds.map((id) => ({ userId: id, conversationId })),
    skipDuplicates: true,
  });

  emitConversationsChanged([...memberIds, ...newIds]);
}

export async function leaveGroup(conversationId: string, userId: string) {
  const memberIds = await getGroupMemberIds(conversationId, userId);

  await prisma.conversationMember.deleteMany({ where: { conversationId, userId } });

  emitConversationsChanged(memberIds);
}
