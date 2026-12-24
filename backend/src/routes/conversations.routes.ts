import { Router } from "express";

import {
  addMembers,
  create,
  index,
  leave,
  markAsRead,
  rename,
} from "../controllers/conversations.controller.js";
import { pin, starred, unpin } from "../controllers/messages.controller.js";
import { asyncHandler } from "../middlewares/async-handler.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { messagesRoutes } from "./messages.routes.js";

export const conversationsRoutes = Router();

conversationsRoutes.get("/", authMiddleware, asyncHandler(index));
conversationsRoutes.get("/starred-messages", authMiddleware, asyncHandler(starred));
conversationsRoutes.post("/", authMiddleware, asyncHandler(create));
conversationsRoutes.patch("/:conversationId", authMiddleware, asyncHandler(rename));
conversationsRoutes.post("/:conversationId/members", authMiddleware, asyncHandler(addMembers));
conversationsRoutes.delete("/:conversationId/members/me", authMiddleware, asyncHandler(leave));
conversationsRoutes.post("/:conversationId/read", authMiddleware, asyncHandler(markAsRead));
conversationsRoutes.post("/:conversationId/pin/:messageId", authMiddleware, asyncHandler(pin));
conversationsRoutes.delete("/:conversationId/pin", authMiddleware, asyncHandler(unpin));
conversationsRoutes.use("/:conversationId/messages", messagesRoutes);


