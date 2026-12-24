import { createSignedMediaUrl } from "../config/supabase.js";
import { prisma } from "../database/prisma.js";
import { emitConversationRead } from "../realtime/socket.js";
import { AppError } from "../utils/app-error.js";

export async function listConversations(userId: string) {
  const conversations = await prisma.conversation.findMany({
    where: {
      members: {
        some: {
          userId,
        },
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
    select: {
      id: true,
      title: true,
      pinnedMessageId: true,
      pinnedMessage: {
        select: {
          id: true,
          content: true,
          type: true,
          fileName: true,
          sender: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      createdAt: true,
      updatedAt: true,
      members: {
        select: {
          userId: true,
          lastReadAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              createdAt: true,
              avatarUrl: true,
            },
          },
        },
      },
      messages: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          id: true,
          content: true,
          type: true,
          fileName: true,
          createdAt: true,
          sender: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  const conversationsWithUnread = await Promise.all(
    conversations.map(async (conversation) => {
      const myMembership = conversation.members.find((m) => m.userId === userId);
      const lastReadAt = myMembership?.lastReadAt ?? new Date(0);

      const unreadCount = await prisma.message.count({
        where: {
          conversationId: conversation.id,
          senderId: { not: userId },
          createdAt: { gt: lastReadAt },
        },
      });

      return {
        id: conversation.id,
        title: conversation.title,
        pinnedMessageId: conversation.pinnedMessageId,
        pinnedMessage: conversation.pinnedMessage,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        unreadCount,
        members: await Promise.all(conversation.members.map(async (m) => ({
          userId: m.userId,
          lastReadAt: m.lastReadAt,
          user: {
            ...m.user,
            avatarUrl: m.user.avatarUrl ? await createSignedMediaUrl(m.user.avatarUrl) : null,
          },
        }))),
        messages: conversation.messages,
      };
    }),
  );

  return conversationsWithUnread;
}

export async function markConversationAsRead(userId: string, conversationId: string) {
  const readAt = new Date();

  await prisma.conversationMember.updateMany({
    where: {
      userId,
      conversationId,
    },
    data: {
      lastReadAt: readAt,
    },
  });

  emitConversationRead(conversationId, userId, readAt);

  return { ok: true };
}



function getDirectConversationKey(firstUserId: string, secondUserId: string) {
  return [firstUserId, secondUserId].sort().join(":");
}

const directConversationSelection = {
  id: true,
  title: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function findOrCreateDirectConversation(
  transaction: import("@prisma/client").Prisma.TransactionClient,
  currentUserId: string,
  participantId: string,
) {
  if (currentUserId === participantId) {
    throw new AppError("Não é possível criar uma conversa com você mesmo.");
  }

  const participant = await transaction.user.findUnique({
    where: { id: participantId },
    select: { id: true },
  });

  if (!participant) {
    throw new AppError("Usuário participante não encontrado.", 404);
  }

  const directKey = getDirectConversationKey(currentUserId, participantId);
  const existingConversation = await transaction.conversation.findUnique({
    where: { directKey },
    select: directConversationSelection,
  });

  if (existingConversation) {
    return existingConversation;
  }

  const legacyConversation = await transaction.conversation.findFirst({
    where: {
      title: null,
      directKey: null,
      AND: [
        {
          members: {
            every: {
              userId: {
                in: [currentUserId, participantId],
              },
            },
          },
        },
        {
          members: {
            some: {
              userId: currentUserId,
            },
          },
        },
        {
          members: {
            some: {
              userId: participantId,
            },
          },
        },
      ],
    },
    select: directConversationSelection,
  });

  if (legacyConversation) {
    return transaction.conversation.update({
      where: { id: legacyConversation.id },
      data: { directKey },
      select: directConversationSelection,
    });
  }

  return transaction.conversation.create({
    data: {
      directKey,
      members: {
        create: [
          { userId: currentUserId },
          { userId: participantId },
        ],
      },
    },
    select: directConversationSelection,
  });
}

export async function createConversation(currentUserId: string, participantId: string) {
  const friendship = await prisma.friendship.findUnique({
    where: {
      userId_friendId: {
        userId: currentUserId,
        friendId: participantId,
      },
    },
  });

  if (!friendship) {
    throw new AppError("Envie um pedido de amizade antes de iniciar uma conversa.", 403);
  }

  return prisma.$transaction((transaction) =>
    findOrCreateDirectConversation(transaction, currentUserId, participantId),
  );
}
export async function createGroupConversation(
  currentUserId: string,
  participantIds: string[],
  title?: string,
) {
  // Remove duplicados e o próprio usuário se foi passado na lista
  const uniqueParticipantIds = Array.from(
    new Set(participantIds.filter((id) => id && id !== currentUserId)),
  );

  if (uniqueParticipantIds.length < 1) {
    throw new AppError("Um grupo precisa ter pelo menos 1 outro participante.");
  }

  // Valida que todos os participantes existem
  const foundUsers = await prisma.user.findMany({
    where: {
      id: {
        in: uniqueParticipantIds,
      },
    },
    select: {
      id: true,
      name: true,
    },
  });

  const friendshipCount = await prisma.friendship.count({
    where: {
      userId: currentUserId,
      friendId: {
        in: uniqueParticipantIds,
      },
    },
  });

  if (friendshipCount !== uniqueParticipantIds.length) {
    throw new AppError("Grupos só podem incluir usuários da sua lista de amigos.", 403);
  }
  if (foundUsers.length !== uniqueParticipantIds.length) {
    throw new AppError("Um ou mais participantes não foram encontrados.", 404);
  }

  const allMemberIds = [currentUserId, ...uniqueParticipantIds];

  // Sem nome, o grupo leva o primeiro nome de cada pessoa. O título é o que diferencia um grupo de uma conversa direta.
  const trimmedTitle =
    title?.trim() ||
    `Grupo: ${foundUsers.map((user) => user.name.split(" ")[0]).join(", ")}`.slice(0, 60);

  return prisma.conversation.create({
    data: {
      title: trimmedTitle,
      members: {
        create: allMemberIds.map((userId) => ({
          userId,
        })),
      },
    },
    select: {
      id: true,
      title: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

