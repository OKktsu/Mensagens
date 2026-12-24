import type { Conversation } from "../../services/api";
import { Avatar } from "../common/Avatar";
import { getConversationTitle, isGroupConversation } from "../../utils/chat-helpers";

type ChatHeaderProps = {
  conversation: Conversation | null;
  currentUserId: string;
  typingText?: string | null;
  isOnline?: boolean;
  onlineUserIds?: Set<string>;
  onStartVoiceCall?: () => void;
  onStartVideoCall?: () => void;
  onSearch?: () => void;
  isDetailsOpen: boolean;
  onToggleDetails: () => void;
  onBack?: () => void;
};

export function ChatHeader({
  conversation,
  currentUserId,
  typingText,
  isOnline,
  onlineUserIds,
  onStartVoiceCall,
  onStartVideoCall,
  onSearch,
  isDetailsOpen,
  onToggleDetails,
  onBack,
}: ChatHeaderProps) {
  if (!conversation) return null;

  const isGroup = isGroupConversation(conversation);
  const title = getConversationTitle(conversation, currentUserId);
  const others = conversation.members.map((m) => m.user).filter((user) => user.id !== currentUserId);
  const onlineOthers = others.filter((user) => onlineUserIds?.has(user.id)).length;
  const detailsLabel = isGroup ? "Dados do grupo" : "Dados do contato";

  const status = isGroup
    ? `${conversation.members.length} pessoas${onlineOthers > 0 ? `, ${onlineOthers} online` : ""}`
    : isOnline
      ? "Online"
      : "Offline";

  return (
    <header className="stitch-chat-header">
      {onBack && (
        <button
          type="button"
          className="stitch-mobile-back-btn"
          onClick={onBack}
          aria-label="Voltar para a lista de conversas"
        >
          <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
        </button>
      )}

      <button
        type="button"
        className="stitch-header-left"
        onClick={onToggleDetails}
        title={detailsLabel}
        aria-expanded={isDetailsOpen}
      >
        <Avatar
          name={title}
          isGroup={isGroup}
          src={isGroup ? undefined : others[0]?.avatarUrl}
          isOnline={!isGroup && isOnline}
          size="medium"
        />
        <span className="stitch-header-info">
          <span className="stitch-header-title">{title}</span>
          <span className={`stitch-header-status ${typingText ? "is-typing" : !isGroup && isOnline ? "is-online" : ""}`}>
            {typingText || status}
          </span>
        </span>
      </button>

      <div className="stitch-header-actions">
        {onStartVoiceCall && (
          <button
            type="button"
            className="stitch-action-btn"
            onClick={onStartVoiceCall}
            title="Ligar por voz"
            aria-label="Ligar por voz"
          >
            <span className="material-symbols-outlined" aria-hidden="true">call</span>
          </button>
        )}
        {onStartVideoCall && (
          <button
            type="button"
            className="stitch-action-btn"
            onClick={onStartVideoCall}
            title="Ligar por vídeo"
            aria-label="Ligar por vídeo"
          >
            <span className="material-symbols-outlined" aria-hidden="true">videocam</span>
          </button>
        )}
        {onSearch && (
          <button
            type="button"
            className="stitch-action-btn"
            onClick={onSearch}
            title="Buscar nesta conversa"
            aria-label="Buscar nesta conversa"
          >
            <span className="material-symbols-outlined" aria-hidden="true">search</span>
          </button>
        )}
        {/* No celular os dados abrem pelo nome da conversa; o botão sai para o nome caber. */}
        <button
          type="button"
          className={`stitch-action-btn details-btn ${isDetailsOpen ? "active" : ""}`}
          onClick={onToggleDetails}
          title={detailsLabel}
          aria-label={detailsLabel}
          aria-expanded={isDetailsOpen}
        >
          <span className="material-symbols-outlined" aria-hidden="true">info</span>
        </button>
      </div>
    </header>
  );
}
