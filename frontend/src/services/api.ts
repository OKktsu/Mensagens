const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3333";

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  bannerColor?: string | null;
  bio?: string | null;
  customStatus?: string | null;
  statusEmoji?: string | null;
};

export type AuthResponse = {
  user: AuthUser;
  token: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  bannerColor?: string | null;
  bio?: string | null;
  customStatus?: string | null;
  statusEmoji?: string | null;
};

export type MessageReaction = {
  id: string;
  emoji: string;
  userId: string;
  user?: {
    id: string;
    name: string;
  };
};

export type Message = {
  id: string;
  content: string;
  type?: "text" | "image" | "audio" | "file";
  fileUrl?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  duration?: number | null;
  isForwarded?: boolean;
  isEdited?: boolean;
  isDeleted?: boolean;
  replyToId?: string | null;
  replyTo?: {
    id: string;
    content: string;
    type?: "text" | "image" | "audio" | "file";
    fileUrl?: string | null;
    fileName?: string | null;
    sender: {
      id: string;
      name: string;
    };
  } | null;
  reactions?: MessageReaction[];
  starredBy?: Array<{
    userId: string;
  }>;
  expiresAt?: string | null;
  ttl?: number | null;
  isOptimistic?: boolean;
  sendError?: boolean;
  createdAt: string;
  updatedAt?: string;
  conversationId?: string;
  senderId?: string;
  sender: User;
};

export type Conversation = {
  id: string;
  title?: string | null;
  isGroup?: boolean;
  pinnedMessageId?: string | null;
  pinnedMessage?: {
    id: string;
    content: string;
    type?: "text" | "image" | "audio" | "file";
    fileName?: string | null;
    sender: {
      id: string;
      name: string;
    };
  } | null;
  createdAt: string;
  updatedAt: string;
  unreadCount?: number;
  members: Array<{
    userId?: string;
    lastReadAt?: string;
    user: User;
  }>;
  messages: Array<{
    id: string;
    content: string;
    createdAt: string;
    expiresAt?: string | null;
    ttl?: number | null;
    isDeleted?: boolean;
    sender: {
      id: string;
      name: string;
    };
  }>;
};

export type CallRecord = {
  id: string;
  callerId: string;
  receiverId: string;
  conversationId?: string | null;
  type: "audio" | "video";
  status: "completed" | "missed" | "rejected";
  duration: number;
  startedAt: string;
  endedAt?: string | null;
  caller: User;
  receiver: User;
  conversation?: {
    id: string;
    title?: string | null;
  } | null;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
  }
}

function offline(): never {
  throw new ApiError("Sem conexão com o servidor. Confira sua internet e tente de novo.");
}

async function request<T>(path: string, options: RequestOptions = {}) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  }).catch(offline);

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(data?.message ?? "Não foi possível completar a ação.", response.status);
  }

  return data as T;
}

export function login(email: string, password: string) {
  return request<AuthResponse>("/auth/login", {
    method: "POST",
    body: {
      email,
      password,
    },
  });
}

export function register(name: string, email: string, password: string) {
  return request<AuthResponse>("/auth/register", {
    method: "POST",
    body: {
      name,
      email,
      password,
    },
  });
}

export function getUsers(token: string) {
  return request<{ users: User[] }>("/users", {
    token,
  });
}
export type ConversationRequest = {
  id: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELED" | "EXPIRED";
  expiresAt: string;
  createdAt: string;
  sender: User;
  receiver: User;
};

export function searchUsers(token: string, query: string) {
  return request<{ users: Array<User & { relationship: "FRIEND" | "NONE" | "INCOMING_REQUEST" | "OUTGOING_REQUEST" }> }>(
    "/users/search?query=" + encodeURIComponent(query),
    { token },
  );
}

export function getReceivedConversationRequests(token: string) {
  return request<{ conversationRequests: ConversationRequest[] }>("/conversation-requests/received", {
    token,
  });
}

export function getSentConversationRequests(token: string) {
  return request<{ conversationRequests: ConversationRequest[] }>("/conversation-requests/sent", {
    token,
  });
}

export function sendConversationRequest(token: string, receiverId: string) {
  return request<{ conversationRequest: ConversationRequest }>("/conversation-requests", {
    method: "POST",
    token,
    body: { receiverId },
  });
}

export function acceptConversationRequest(token: string, requestId: string) {
  return request<{ conversation: Conversation }>("/conversation-requests/" + requestId + "/accept", {
    method: "POST",
    token,
  });
}

export function rejectConversationRequest(token: string, requestId: string) {
  return request<void>("/conversation-requests/" + requestId + "/reject", {
    method: "POST",
    token,
  });
}

export function cancelConversationRequest(token: string, requestId: string) {
  return request<void>("/conversation-requests/" + requestId, {
    method: "DELETE",
    token,
  });
}

export function getConversations(token: string) {
  return request<{ conversations: Conversation[] }>("/conversations", {
    token,
  });
}

export function createConversation(token: string, participantId: string) {
  return request<{ conversation: Conversation }>("/conversations", {
    method: "POST",
    token,
    body: {
      participantId,
    },
  });
}

export function createGroup(
  token: string,
  participantIds: string[],
  title?: string,
) {
  return request<{ conversation: Conversation }>("/conversations", {
    method: "POST",
    token,
    body: {
      participantIds,
      title: title?.trim() || undefined,
    },
  });
}

export type GetMessagesResponse = {
  messages: Message[];
  hasMore?: boolean;
  nextCursor?: string | null;
};

export function getMessages(
  token: string,
  conversationId: string,
  options?: { limit?: number; before?: string },
) {
  const params = new URLSearchParams();
  if (options?.limit) params.set("limit", String(options.limit));
  if (options?.before) params.set("before", options.before);

  const qs = params.toString();
  return request<GetMessagesResponse>(
    `/conversations/${conversationId}/messages${qs ? `?${qs}` : ""}`,
    {
      token,
    },
  );
}

export type SendMessagePayload = {
  content?: string;
  type?: "text" | "image" | "audio" | "file";
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  duration?: number;
  replyToId?: string;
  isForwarded?: boolean;
  ttl?: number;
};

export function sendMessage(
  token: string,
  conversationId: string,
  payload: string | SendMessagePayload,
) {
  const body = typeof payload === "string" ? { content: payload } : payload;

  return request<{ message: Message }>(`/conversations/${conversationId}/messages`, {
    method: "POST",
    token,
    body,
  });
}

export function updateMessage(
  token: string,
  conversationId: string,
  messageId: string,
  content: string,
) {
  return request<{ message: Message }>(
    `/conversations/${conversationId}/messages/${messageId}`,
    {
      method: "PATCH",
      token,
      body: { content },
    },
  );
}

export function deleteMessage(
  token: string,
  conversationId: string,
  messageId: string,
) {
  return request<{ message: Message }>(
    `/conversations/${conversationId}/messages/${messageId}`,
    {
      method: "DELETE",
      token,
    },
  );
}

export function toggleReaction(
  token: string,
  conversationId: string,
  messageId: string,
  emoji: string,
) {
  return request<{ reactions: MessageReaction[] }>(
    `/conversations/${conversationId}/messages/${messageId}/reactions`,
    {
      method: "POST",
      token,
      body: { emoji },
    },
  );
}

export function toggleStarMessage(
  token: string,
  conversationId: string,
  messageId: string,
) {
  return request<{ isStarred: boolean }>(
    `/conversations/${conversationId}/messages/${messageId}/star`,
    {
      method: "POST",
      token,
    },
  );
}

export function pinMessage(
  token: string,
  conversationId: string,
  messageId: string,
) {
  return request<{ ok: boolean; pinnedMessage: Message }>(
    `/conversations/${conversationId}/pin/${messageId}`,
    {
      method: "POST",
      token,
    },
  );
}

export function unpinMessage(token: string, conversationId: string) {
  return request<{ ok: boolean }>(`/conversations/${conversationId}/pin`, {
    method: "DELETE",
    token,
  });
}

export async function uploadFile(
  token: string,
  file: File | Blob,
  fileName?: string,
): Promise<{
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  type: "image" | "audio" | "file";
}> {
  const formData = new FormData();
  if (file instanceof File) {
    formData.append("file", file);
  } else {
    formData.append("file", file, fileName || "audio_gravado.webm");
  }

  const response = await fetch(`${API_URL}/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  }).catch(offline);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Falha ao enviar arquivo.");
  }

  return response.json();
}

export function getMediaUrl(path?: string | null): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("blob:")) {
    return path;
  }
  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

export function markConversationAsRead(token: string, conversationId: string) {
  return request<{ ok: boolean }>(`/conversations/${conversationId}/read`, {
    method: "POST",
    token,
  });
}

export function getCalls(token: string) {
  return request<{ calls: CallRecord[] }>("/calls", {
    token,
  });
}

export function createCallLog(
  token: string,
  data: {
    receiverId: string;
    conversationId?: string;
    type: "audio" | "video";
    status: "completed" | "missed" | "rejected";
    duration: number;
    startedAt?: string;
    endedAt?: string;
  },
) {
  return request<{ call: CallRecord }>("/calls", {
    method: "POST",
    token,
    body: data,
  });
}

export type LinkPreviewData = {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  favicon?: string;
  themeColor?: string;
  mediaType?: string;
};

export function getLinkPreview(token: string, url: string) {
  return request<{ preview: LinkPreviewData | null }>(
    `/link-preview?url=${encodeURIComponent(url)}`,
    {
      method: "GET",
      token,
    },
  );
}

export type SearchCategory =
  | "all"
  | "conversations"
  | "messages"
  | "users"
  | "media"
  | "links"
  | "files";

export type SearchConversationResult = {
  id: string;
  title: string;
  isGroup: boolean;
  memberCount: number;
  avatarUrl?: string | null;
  lastMessage?: {
    content: string;
    createdAt: string;
    senderName: string;
    type: string;
  } | null;
  updatedAt: string;
};

export type SearchMessageResult = {
  id: string;
  content: string;
  type: string;
  fileUrl?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  createdAt: string;
  conversationId: string;
  conversationTitle?: string | null;
  sender: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string | null;
  };
};

export type SearchUserResult = {
  id: string;
  relationship?: "FRIEND" | "NONE" | "INCOMING_REQUEST" | "OUTGOING_REQUEST";
  requestId?: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  customStatus?: string | null;
  statusEmoji?: string | null;
  bio?: string | null;
};

export type SearchResults = {
  conversations: SearchConversationResult[];
  messages: SearchMessageResult[];
  users: SearchUserResult[];
  totalMatches: number;
};

export function searchGlobal(
  token: string,
  query: string,
  category: SearchCategory = "all",
  conversationId?: string,
) {
  let url = `/search?q=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}`;
  if (conversationId) {
    url += `&conversationId=${encodeURIComponent(conversationId)}`;
  }

  return request<{ results: SearchResults }>(url, {
    method: "GET",
    token,
  });
}

export type UpdateProfilePayload = {
  name?: string;
  bio?: string | null;
  bannerColor?: string | null;
  customStatus?: string | null;
  statusEmoji?: string | null;
};

export async function updateUserProfile(
  token: string,
  payload: UpdateProfilePayload,
): Promise<{ user: User }> {
  return request<{ user: User }>("/users/profile", {
    method: "PATCH",
    token,
    body: payload,
  });
}

export async function uploadUserAvatar(
  token: string,
  file: File,
): Promise<{ user: User }> {
  const formData = new FormData();
  formData.append("avatar", file);

  const response = await fetch(`${API_URL}/users/avatar`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  }).catch(offline);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Falha ao enviar avatar.");
  }

  return response.json();
}

export async function removeUserAvatar(token: string): Promise<{ user: User }> {
  return request<{ user: User }>("/users/avatar", {
    method: "DELETE",
    token,
  });
}

export async function uploadUserBanner(
  token: string,
  file: File,
): Promise<{ user: User }> {
  const formData = new FormData();
  formData.append("banner", file);

  const response = await fetch(`${API_URL}/users/banner`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  }).catch(offline);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Falha ao enviar banner.");
  }

  return response.json();
}

export async function removeUserBanner(token: string): Promise<{ user: User }> {
  return request<{ user: User }>("/users/banner", {
    method: "DELETE",
    token,
  });
}

export async function getUserProfile(
  token: string,
  userId?: string,
): Promise<{ user: User }> {
  const endpoint = userId ? `/users/profile/${userId}` : "/users/profile";
  return request<{ user: User }>(endpoint, {
    method: "GET",
    token,
  });
}

export function removeFriend(token: string, friendId: string) {
  return request<{ ok: boolean }>(`/users/friends/${friendId}`, { method: "DELETE", token });
}

export function renameGroup(token: string, conversationId: string, title: string) {
  return request<{ ok: boolean }>(`/conversations/${conversationId}`, { method: "PATCH", token, body: { title } });
}

export function addGroupMembers(token: string, conversationId: string, participantIds: string[]) {
  return request<{ ok: boolean }>(`/conversations/${conversationId}/members`, {
    method: "POST",
    token,
    body: { participantIds },
  });
}

export function leaveGroup(token: string, conversationId: string) {
  return request<{ ok: boolean }>(`/conversations/${conversationId}/members/me`, { method: "DELETE", token });
}

export function getStarredMessages(token: string) {
  return request<{ messages: Message[] }>("/conversations/starred-messages", { token });
}
