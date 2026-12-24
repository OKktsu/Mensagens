import { useMemo } from "react";
import type { Conversation } from "../../services/api";
import { Avatar } from "../common/Avatar";
import {
  formatListTime,
  getConversationTitle,
  getLastActivity,
  getMessagePreview,
  isGroupConversation,
} from "../../utils/chat-helpers";

type ConversationListProps = {
  conversations: Conversation[];
  selectedConversationId: string | null;
  currentUserId: string;
  typingMap?: Record<string, string[]>;
  onlineUserIds?: Set<string>;
  isLoading?: boolean;
  loadError?: string;
  onRetryLoad?: () => void;
  onSelectConversation: (conversationId: string) => void;
  onOpenCreateGroup: () => void;
  onOpenFriends: () => void;
};

function ConversationListSkeleton() {
  return (
    <div className="conv-list-skeleton" aria-busy="true" aria-label="Carregando conversas...">
      <div className="section-header-row" style={{ padding: "4px 8px" }}>
        <span className="conv-skeleton-title" style={{ width: "90px", height: "10px" }} />
      </div>
      {[1, 2, 3, 4, 5].map((item) => (
        <div key={`conv-skel-${item}`} className="conv-skeleton-item">
          <div className="conv-skeleton-avatar" />
          <div className="conv-skeleton-info">
            <div className="conv-skeleton-title-row">
              <div className="conv-skeleton-title" style={{ width: item % 2 === 0 ? "110px" : "140px" }} />
              <div className="conv-skeleton-time" />
            </div>
            <div className="conv-skeleton-snippet" style={{ width: item % 2 === 0 ? "180px" : "120px" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function getSnippet(conversation: Conversation, currentUserId: string, isGroup: boolean): string {
  const lastMessage = conversation.messages[0];
  if (!lastMessage) {
    return "Nenhuma mensagem ainda";
  }

  const text = getMessagePreview(lastMessage);
  if (lastMessage.sender.id === currentUserId) {
    return `Você: ${text}`;
  }
  return isGroup ? `${lastMessage.sender.name.split(" ")[0]}: ${text}` : text;
}

export function ConversationList({
  conversations,
  selectedConversationId,
  currentUserId,
  typingMap,
  onlineUserIds,
  isLoading = false,
  loadError,
  onRetryLoad,
  onSelectConversation,
  onOpenCreateGroup,
  onOpenFriends,
}: ConversationListProps) {
  const visibleConversations = useMemo(
    () =>
      [...conversations].sort((a, b) => getLastActivity(b).localeCompare(getLastActivity(a))),
    [conversations],
  );

  if (isLoading) {
    return <ConversationListSkeleton />;
  }

  if (loadError) {
    return (
      <div className="conversation-list-empty" role="alert">
        <span className="material-symbols-outlined" aria-hidden="true">cloud_off</span>
        <strong>Não deu para carregar suas conversas</strong>
        <p>{loadError}</p>
        <button type="button" onClick={onRetryLoad}>Tentar de novo</button>
      </div>
    );
  }

  if (visibleConversations.length === 0) {
    return (
      <div className="conversation-list-empty">
        <span className="material-symbols-outlined" aria-hidden="true">forum</span>
        <strong>Nenhuma conversa ainda</strong>
        <p>Adicione um amigo pelo nome ou e-mail. Quando ele aceitar, a conversa aparece aqui.</p>
        <button type="button" onClick={onOpenFriends}>Adicionar amigo</button>
      </div>
    );
  }

  return (
    <>
    <div className="list-shortcuts">
      <button type="button" className="btn btn-main" onClick={onOpenFriends}>
        <span className="material-symbols-outlined" aria-hidden="true">person_add</span>
        Adicionar amigo
      </button>
      <button type="button" className="btn" onClick={onOpenCreateGroup}>
        <span className="material-symbols-outlined" aria-hidden="true">group_add</span>
        Novo grupo
      </button>
    </div>
    <ul className="conversation-stream-viewport" aria-label="Conversas">
      {visibleConversations.map((conversation) => {
        const isGroup = isGroupConversation(conversation);
        const isSelected = conversation.id === selectedConversationId;
        const title = getConversationTitle(conversation, currentUserId);
        const otherUser = conversation.members.find((m) => m.user.id !== currentUserId)?.user;
        const typers = typingMap?.[conversation.id] ?? [];
        const unread = conversation.unreadCount ?? 0;

        return (
          <li key={conversation.id}>
            <button
              type="button"
              className={`stream-item-card ${isSelected ? "is-active" : ""} ${unread > 0 ? "has-unread" : ""}`}
              aria-current={isSelected ? "true" : undefined}
              onClick={() => onSelectConversation(conversation.id)}
            >
              <Avatar
                name={title}
                isGroup={isGroup}
                src={isGroup ? undefined : otherUser?.avatarUrl}
                isOnline={!isGroup && Boolean(otherUser && onlineUserIds?.has(otherUser.id))}
                size="medium"
              />

              <span className="item-center-info">
                <span className="item-header-line">
                  <span className="item-title">{title}</span>
                  <span className="item-time-stamp">{formatListTime(getLastActivity(conversation))}</span>
                </span>

                <span className="item-subtitle-line">
                  {typers.length > 0 ? (
                    <span className="item-snippet is-typing">
                      {isGroup ? `${typers[0].split(" ")[0]} está digitando...` : "digitando..."}
                    </span>
                  ) : (
                    <span className="item-snippet">{getSnippet(conversation, currentUserId, isGroup)}</span>
                  )}

                  {unread > 0 && (
                    <span className="item-unread-pill" aria-label={`${unread} não lidas`}>
                      {unread > 99 ? "99+" : unread}
                    </span>
                  )}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
    </>
  );
}
