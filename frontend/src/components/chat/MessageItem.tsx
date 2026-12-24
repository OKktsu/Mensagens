import { useState, useMemo, useEffect, useRef } from "react";
import type { Message, User } from "../../services/api";
import { getMediaUrl } from "../../services/api";
import { formatTime, getMessagePreview } from "../../utils/chat-helpers";
import { extractFirstUrl, parseTextWithLinks } from "../../utils/link-extractor";
import { useCachedMedia } from "../../utils/media-cache";
import { AudioPlayer } from "./AudioPlayer";
import { LinkPreviewCard } from "./LinkPreviewCard";
import { MessageActions } from "./MessageActions";
import { Avatar } from "../common/Avatar";
import { TOUCH_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";

const LONG_PRESS_MS = 450;

type MessageItemProps = {
  message: Message;
  currentUserId: string;
  isMine: boolean;
  isRead?: boolean;
  isPinned?: boolean;
  /** Mesma pessoa, logo em seguida: esconde foto e nome repetidos. */
  isContinuation?: boolean;
  /** Em conversa de duas pessoas o nome não acrescenta nada. */
  showAuthor?: boolean;
  token?: string | null;
  onImageClick?: (url: string) => void;
  onPdfClick?: (url: string, fileName?: string) => void;
  onReply?: (message: Message) => void;
  onForward?: (message: Message) => void;
  onEdit?: (message: Message) => void;
  onDelete?: (messageId: string) => void;
  onReaction?: (messageId: string, emoji: string) => void;
  onToggleStar?: (messageId: string) => void;
  onPin?: (messageId: string) => void;
  onUnpin?: () => void;
  onJumpToQuotedMessage?: (messageId: string) => void;
  onUserClick?: (user: User) => void;
  onRetry?: (message: Message) => void;
};

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatFileName(fileName?: string | null): string {
  if (!fileName) return "Documento";
  let cleaned = fileName.replace(/^\d+[-_]\d+[-_]?/, "").replace(/^[a-f0-9-]{36}[-_]/i, "");
  cleaned = cleaned.replace(/^\d{10,14}[-_]/, "");
  return cleaned || fileName;
}

function formatRemainingTime(seconds: number): string {
  if (seconds <= 0) return "Expirando...";
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs > 0 ? `${secs}s` : ""}`;
  }
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${mins > 0 ? `${mins}m` : ""}`;
}

export function MessageItem({
  message,
  currentUserId,
  isMine,
  isRead,
  isPinned = false,
  isContinuation = false,
  showAuthor = true,
  token,
  onImageClick,
  onPdfClick,
  onReply,
  onForward,
  onEdit,
  onDelete,
  onReaction,
  onToggleStar,
  onPin,
  onUnpin,
  onJumpToQuotedMessage,
  onUserClick,
  onRetry,
}: MessageItemProps) {
  const [actionsMode, setActionsMode] = useState<"react" | "all" | null>(null);
  const [actionsAnchor, setActionsAnchor] = useState<HTMLElement | null>(null);
  const isTouch = useMediaQuery(TOUCH_QUERY);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const type = message.type || "text";
  const isDeleted = Boolean(message.isDeleted);
  const isStarred = message.starredBy?.some((s) => s.userId === currentUserId) ?? false;

  // ⏱️ Contagem regressiva em tempo real para mensagens autodestrutivas (TTL)
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(() => {
    if (!message.expiresAt) return null;
    const diff = Math.max(0, Math.ceil((new Date(message.expiresAt).getTime() - Date.now()) / 1000));
    return diff;
  });

  useEffect(() => {
    if (!message.expiresAt || isDeleted) return;

    const calculateRemaining = () => {
      const diff = Math.max(0, Math.ceil((new Date(message.expiresAt!).getTime() - Date.now()) / 1000));
      setSecondsRemaining(diff);
      return diff;
    };

    const initialDiff = calculateRemaining();
    if (initialDiff <= 0) return;

    const interval = setInterval(() => {
      const diff = calculateRemaining();
      if (diff <= 0) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [message.expiresAt, isDeleted]);

  // Cache local permanente no IndexedDB (0ms de carregamento)
  const rawMediaUrl = message.fileUrl ? getMediaUrl(message.fileUrl) : null;
  const { mediaUrl: cachedMediaUrl } = useCachedMedia(rawMediaUrl);
  const effectiveMediaUrl = cachedMediaUrl || rawMediaUrl || "";

  // Detecção de link e PDF
  const firstUrl = useMemo(
    () => (type === "text" && !isDeleted ? extractFirstUrl(message.content) : null),
    [type, isDeleted, message.content],
  );

  const textSegments = useMemo(
    () => (message.content ? parseTextWithLinks(message.content) : []),
    [message.content],
  );

  const isPdf = useMemo(() => {
    return (
      message.fileName?.toLowerCase().endsWith(".pdf") ||
      effectiveMediaUrl.toLowerCase().includes(".pdf")
    );
  }, [message.fileName, effectiveMediaUrl]);

  // Agrupa reações por emoji
  const groupedReactions = useMemo(() => {
    const map = new Map<string, { count: number; hasMine: boolean }>();
    if (!message.reactions) return map;

    for (const r of message.reactions) {
      const existing = map.get(r.emoji) ?? { count: 0, hasMine: false };
      existing.count += 1;
      if (r.userId === currentUserId) {
        existing.hasMine = true;
      }
      map.set(r.emoji, existing);
    }
    return map;
  }, [message.reactions, currentUserId]);

  const isMessageExpired = Boolean(
    (message.expiresAt && secondsRemaining !== null && secondsRemaining <= 0) ||
    message.content === "Esta mensagem expirou" ||
    (isDeleted && Boolean(message.ttl || message.expiresAt))
  );
  const isTtlActive = Boolean(message.expiresAt && !isDeleted && !isMessageExpired);
  const hasActions = !isDeleted && !isMessageExpired && !message.isOptimistic && !message.sendError;
  const showHeader = !isContinuation;

  const openActions = (mode: "react" | "all", anchor: HTMLElement | null) => {
    setActionsAnchor(anchor);
    setActionsMode(mode);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => cancelLongPress, []);

  return (
    <div
      id={`message-${message.id}`}
      className={`stitch-message-row ${isMine ? "is-mine" : "is-theirs"} ${isTtlActive ? "has-ttl" : ""} ${message.ttl ? "is-whisper" : ""} ${isMessageExpired || isDeleted ? "is-gone" : ""} ${message.isOptimistic ? "is-optimistic" : ""} ${message.sendError ? "has-send-error" : ""} ${isContinuation ? "is-continuation" : ""} ${actionsMode ? "has-menu-open" : ""}`}
      onTouchStart={() => {
        if (!hasActions) return;
        cancelLongPress();
        longPressTimerRef.current = setTimeout(() => openActions("all", null), LONG_PRESS_MS);
      }}
      onTouchMove={cancelLongPress}
      onTouchEnd={cancelLongPress}
      onTouchCancel={cancelLongPress}
      onContextMenu={(event) => {
        // No celular, segurar a mensagem abre as ações no lugar do menu do navegador.
        if (isTouch && hasActions) event.preventDefault();
      }}
    >
      {/* Só as falas dos outros têm foto; as minhas ficam à direita. */}
      {!isMine && (
        <div className="stitch-msg-avatar-col">
          {showHeader && (
            <button
              type="button"
              className="stitch-msg-avatar-btn"
              onClick={() => onUserClick?.(message.sender)}
              aria-label={`Ver perfil de ${message.sender.name}`}
            >
              <Avatar name={message.sender.name} src={message.sender.avatarUrl} size="normal" />
            </button>
          )}
        </div>
      )}

      <div className="stitch-msg-content-col">
        {showHeader && showAuthor && !isMine && (
          <button type="button" className="stitch-msg-author" onClick={() => onUserClick?.(message.sender)}>
            {message.sender.name}
          </button>
        )}

        <div className="balloon">
        {/* Tag de Mensagem Encaminhada */}
        {message.isForwarded && (
          <div className="stitch-msg-forwarded">
            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">forward</span>
            <span>Encaminhada</span>
          </div>
        )}

        {/* Bloco de Citação / Resposta */}
        {message.replyTo && !isDeleted && !isMessageExpired && (
          <button
            type="button"
            className="stitch-msg-reply-quote"
            onClick={() => onJumpToQuotedMessage?.(message.replyTo!.id)}
            title="Ir para a mensagem citada"
          >
            <strong className="stitch-quote-author">
              {message.replyTo.sender.id === currentUserId ? "Você" : message.replyTo.sender.name}
            </strong>
            <span className="stitch-quote-text">
              {getMessagePreview(message.replyTo)}
            </span>
          </button>
        )}

        {/* Corpo da Mensagem */}
        {isMessageExpired ? (
          <div className="stitch-msg-expired-card">
            <span className="material-symbols-outlined stitch-expired-icon">
              history_toggle_off
            </span>
            <span className="stitch-expired-text">Esta mensagem expirou</span>
          </div>
        ) : isDeleted ? (
          <div className="stitch-msg-deleted-card">
            <span className="material-symbols-outlined stitch-deleted-icon">
              remove_circle_outline
            </span>
            <span className="stitch-deleted-text">Esta mensagem foi apagada</span>
          </div>
        ) : (
          <div className="stitch-msg-body">
            {/* Foto / Imagem */}
            {type === "image" && effectiveMediaUrl && (
              <div className="stitch-msg-image-wrap">
                <img
                  src={effectiveMediaUrl}
                  alt={message.content || "Foto enviada"}
                  className="stitch-msg-image-thumb"
                  onClick={() => onImageClick?.(effectiveMediaUrl)}
                  loading="lazy"
                />
                {message.content && (
                  <p className="stitch-msg-text caption">{message.content}</p>
                )}
              </div>
            )}

            {/* Áudio de Voz */}
            {type === "audio" && effectiveMediaUrl && (
              <div className="stitch-msg-audio-wrap">
                <AudioPlayer src={effectiveMediaUrl} duration={message.duration} />
              </div>
            )}

            {/* Arquivo / Documento */}
            {type === "file" && effectiveMediaUrl && (
              <div
                className="stitch-msg-file-card"
                onClick={() => {
                  if (isPdf && onPdfClick) {
                    onPdfClick(effectiveMediaUrl, formatFileName(message.fileName));
                  }
                }}
              >
                <div className="stitch-file-icon">
                  <span className={`material-symbols-outlined text-[20px] ${isPdf ? "text-rose-400" : "text-violet-400"}`}>
                    {isPdf ? "picture_as_pdf" : "description"}
                  </span>
                </div>
                <div className="stitch-file-meta">
                  <strong className="stitch-file-name" title={message.fileName || undefined}>
                    {formatFileName(message.fileName)}
                  </strong>
                  <span className="stitch-file-size">
                    {formatBytes(message.fileSize)}
                    {isPdf && " • Visualizar PDF"}
                  </span>
                </div>
                <a
                  href={effectiveMediaUrl}
                  download={formatFileName(message.fileName)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="stitch-file-dl-btn"
                  onClick={(e) => e.stopPropagation()}
                  title="Baixar arquivo"
                >
                  <span className="material-symbols-outlined text-[16px]">download</span>
                </a>
              </div>
            )}

            {/* Texto com Links Clicáveis e Preview Card */}
            {type === "text" && (
              <div className="stitch-msg-text-block">
                <p className="stitch-msg-text">
                  {textSegments.map((segment, idx) =>
                    segment.type === "link" ? (
                      <a
                        key={idx}
                        href={segment.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="stitch-inline-link"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {segment.content}
                      </a>
                    ) : (
                      <span key={idx}>{segment.content}</span>
                    ),
                  )}
                </p>
                {firstUrl && (
                  <div className="stitch-msg-preview-wrap">
                    <LinkPreviewCard url={firstUrl} token={token} />
                  </div>
                )}
              </div>
            )}

            {/* Barra de Progresso de Autodestruição (TTL) */}
            {isTtlActive && message.ttl && secondsRemaining !== null && secondsRemaining > 0 && (
              <div className="stitch-msg-ttl-progress-track" title={`Expira em ${formatRemainingTime(secondsRemaining)}`}>
                <div
                  className={`stitch-msg-ttl-progress-bar ${secondsRemaining <= 10 ? "urgent" : ""}`}
                  style={{
                    width: `${Math.min(100, Math.max(0, (secondsRemaining / message.ttl) * 100))}%`,
                  }}
                />
              </div>
            )}
          </div>
        )}

          <div className="balloon-foot">
          {/* BADGE DE AUTODESTRUIÇÃO (TTL) EM TEMPO REAL */}
          {isTtlActive && secondsRemaining !== null && (
            <span
              className={`stitch-msg-ttl-pill ${secondsRemaining <= 10 ? "urgent" : ""}`}
              title="Mensagem temporária: some quando o tempo acabar"
            >
              <span className="material-symbols-outlined text-[13px] stitch-ttl-flame-icon">
                timer
              </span>
              <span>{formatRemainingTime(secondsRemaining)}</span>
            </span>
          )}

          {isMine && !isDeleted && !isMessageExpired && (
            message.sendError ? (
              <span className="stitch-msg-error-container" title="Falha ao enviar mensagem">
                <span className="material-symbols-outlined stitch-msg-error-icon">error</span>
                {onRetry && (
                  <button
                    type="button"
                    onClick={() => onRetry(message)}
                    className="stitch-msg-retry-btn"
                    title="Tentar enviar novamente"
                  >
                    Reenviar
                  </button>
                )}
              </span>
            ) : message.isOptimistic ? (
              <span
                className="material-symbols-outlined stitch-msg-check pending"
                title="Enviando..."
              >
                schedule
              </span>
            ) : (
              <span
                className={`material-symbols-outlined stitch-msg-check ${
                  isRead ? "read" : "delivered"
                }`}
                title={isRead ? "Lida" : "Enviada"}
              >
                done_all
              </span>
            )
          )}
          {message.isEdited && !isDeleted && !isMessageExpired && (
            <span className="stitch-msg-edited-tag">editada</span>
          )}
          {isStarred && (
            <span className="material-symbols-outlined stitch-msg-star" title="Nos seus favoritos">
              star
            </span>
          )}
            <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
          </div>
        </div>

        {/* Linha de Reações Agrupadas */}
        {groupedReactions.size > 0 && !isDeleted && (
          <div className="stitch-msg-reactions-row">
            {Array.from(groupedReactions.entries()).map(([emoji, data]) => (
              <button
                key={emoji}
                type="button"
                className={`stitch-reaction-chip ${data.hasMine ? "reacted" : ""}`}
                onClick={() => onReaction?.(message.id, emoji)}
                aria-pressed={data.hasMine}
                title={data.hasMine ? "Tirar minha reação" : "Reagir também"}
              >
                <span className="stitch-reaction-emoji">{emoji}</span>
                <span className="stitch-reaction-count">{data.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Com mouse: atalhos ao passar por cima. No toque: um botão discreto (segurar a mensagem também abre). */}
      {hasActions && (
        <div className="stitch-msg-hover-toolbar">
          {!isTouch && (
            <>
              <button
                type="button"
                className="stitch-hover-btn"
                onClick={(event) => openActions("react", event.currentTarget)}
                title="Reagir"
                aria-label="Reagir"
              >
                <span className="material-symbols-outlined" aria-hidden="true">add_reaction</span>
              </button>
              <button
                type="button"
                className="stitch-hover-btn"
                onClick={() => onReply?.(message)}
                title="Responder"
                aria-label="Responder"
              >
                <span className="material-symbols-outlined" aria-hidden="true">reply</span>
              </button>
            </>
          )}
          <button
            type="button"
            className="stitch-hover-btn"
            onClick={(event) => openActions("all", event.currentTarget)}
            title="Mais ações"
            aria-label="Mais ações"
            aria-haspopup="dialog"
          >
            <span className="material-symbols-outlined" aria-hidden="true">more_horiz</span>
          </button>
        </div>
      )}

      {actionsMode && (
        <MessageActions
          anchor={actionsAnchor}
          mode={actionsMode}
          myReactions={
            new Set(Array.from(groupedReactions).filter(([, data]) => data.hasMine).map(([emoji]) => emoji))
          }
          text={type === "text" ? message.content : undefined}
          isMine={isMine}
          isPinned={isPinned}
          isStarred={isStarred}
          canEdit={isMine && type === "text"}
          onReaction={(emoji) => onReaction?.(message.id, emoji)}
          onReply={() => onReply?.(message)}
          onForward={() => onForward?.(message)}
          onTogglePin={() => (isPinned ? onUnpin?.() : onPin?.(message.id))}
          onToggleStar={() => onToggleStar?.(message.id)}
          onEdit={() => onEdit?.(message)}
          onDelete={() => onDelete?.(message.id)}
          onClose={() => setActionsMode(null)}
        />
      )}
    </div>
  );
}
