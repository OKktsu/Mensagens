import type { Request, Response } from "express";

import {
  createConversation,
  createGroupConversation,
  listConversations,
  markConversationAsRead,
} from "../services/conversations.service.js";
import { addGroupMembers, leaveGroup, renameGroup } from "../services/groups.service.js";
import { emitConversationCreated } from "../realtime/socket.js";
import { AppError } from "../utils/app-error.js";

function getAuthenticatedUserId(request: Request) {
  if (!request.userId) {
    throw new AppError("Usuário não autenticado.", 401);
  }

  return request.userId;
}

export async function index(request: Request, response: Response) {
  const userId = getAuthenticatedUserId(request);
  const conversations = await listConversations(userId);

  return response.json({
    conversations,
  });
}

export async function markAsRead(request: Request, response: Response) {
  const userId = getAuthenticatedUserId(request);
  const { conversationId } = request.params;

  if (!conversationId) {
    throw new AppError("conversationId é obrigatório.");
  }

  await markConversationAsRead(userId, String(conversationId));

  return response.json({
    ok: true,
  });
}

export async function create(request: Request, response: Response) {

  const userId = getAuthenticatedUserId(request);
  const { participantId, participantIds, title } = request.body;

  // Criação de Grupo
  if (Array.isArray(participantIds) && participantIds.length > 0) {
    const conversation = await createGroupConversation(
      userId,
      participantIds.map(String),
      typeof title === "string" ? title : undefined,
    );

    emitConversationCreated(participantIds.map(String));

    return response.status(201).json({
      conversation,
    });
  }

  // Criação de Conversa Direta (1 a 1)
  if (participantId) {
    const conversation = await createConversation(userId, String(participantId));

    return response.status(201).json({
      conversation,
    });
  }

  throw new AppError("participantId ou participantIds é obrigatório.");
}



export async function rename(request: Request, response: Response) {
  const userId = getAuthenticatedUserId(request);
  await renameGroup(String(request.params.conversationId), userId, String(request.body?.title ?? ""));

  return response.json({ ok: true });
}

export async function addMembers(request: Request, response: Response) {
  const userId = getAuthenticatedUserId(request);
  const participantIds: unknown = request.body?.participantIds;

  await addGroupMembers(
    String(request.params.conversationId),
    userId,
    Array.isArray(participantIds) ? participantIds.map(String) : [],
  );

  return response.status(201).json({ ok: true });
}

export async function leave(request: Request, response: Response) {
  const userId = getAuthenticatedUserId(request);
  await leaveGroup(String(request.params.conversationId), userId);

  return response.json({ ok: true });
}
