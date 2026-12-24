import { FormEvent, useRef, useEffect, useLayoutEffect, useState } from "react";
import type { Message } from "../../services/api";
import { getMessagePreview } from "../../utils/chat-helpers";
import { TOUCH_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { ActionMenu } from "../common/ActionMenu";
import { EmojiPicker } from "./EmojiPicker";
import { VoiceRecorder } from "./VoiceRecorder";

type MessageInputProps = {
  messageText: string;
  onMessageChange: (text: string) => void;
  onSendMessage: (event: FormEvent<HTMLFormElement>, ttl?: number) => void;
  onSendFile?: (file: File, ttl?: number) => void;
  onSendVoiceNote?: (audioBlob: Blob, duration: number, ttl?: number) => void;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
  replyingToMessage?: Message | null;
  onCancelReply?: () => void;
  editingMessage?: Message | null;
  onCancelEdit?: () => void;
  onSaveEdit?: (newContent: string) => void;
  disabled: boolean;
  isUploading?: boolean;
  onError?: (message: string) => void;
};

const MAX_FIELD_HEIGHT = 140;

const TTL_PRESETS: Array<{ label: string; seconds: number | null }> = [
  { label: "Não apagar", seconds: null },
  { label: "10 segundos", seconds: 10 },
  { label: "1 minuto", seconds: 60 },
  { label: "5 minutos", seconds: 300 },
  { label: "1 hora", seconds: 3600 },
  { label: "24 horas", seconds: 86400 },
];

function getTtlLabel(seconds: number): string {
  return TTL_PRESETS.find((preset) => preset.seconds === seconds)?.label ?? `${seconds} segundos`;
}

export function MessageInput({
  messageText,
  onMessageChange,
  onSendMessage,
  onSendFile,
  onSendVoiceNote,
  onTypingStart,
  onTypingStop,
  replyingToMessage,
  onCancelReply,
  editingMessage,
  onCancelEdit,
  onSaveEdit,
  disabled,
  isUploading = false,
  onError,
}: MessageInputProps) {
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [selectedTtl, setSelectedTtl] = useState<number | null>(null);
  const [openMenu, setOpenMenu] = useState<"attach" | "ttl" | null>(null);
  const isTouch = useMediaQuery(TOUCH_QUERY);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const attachButtonRef = useRef<HTMLButtonElement | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);
  const onTypingStopRef = useRef(onTypingStop);
  onTypingStopRef.current = onTypingStop;

  // O campo cresce com o texto até um limite; depois disso, rola.
  useLayoutEffect(() => {
    const field = inputRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${Math.min(field.scrollHeight, MAX_FIELD_HEIGHT)}px`;
  }, [messageText, isRecording]);

  // Foca no input quando entrar em modo resposta ou edição
  useEffect(() => {
    if (replyingToMessage || editingMessage) {
      inputRef.current?.focus();
    }
  }, [replyingToMessage, editingMessage]);

  // Limpa o timer quando o componente desmontar
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }
      if (isTypingRef.current) {
        onTypingStopRef.current?.();
      }
    };
  }, []);

  function handleInputChange(value: string) {
    onMessageChange(value);

    if (disabled || editingMessage) return;

    if (!isTypingRef.current && value.trim()) {
      isTypingRef.current = true;
      onTypingStart?.();
    }

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }

    if (!value.trim()) {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        onTypingStop?.();
      }
      return;
    }

    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      onTypingStop?.();
    }, 2000);
  }

  function handleSelectEmoji(emoji: string) {
    const input = inputRef.current;
    if (!input) {
      handleInputChange(messageText + emoji);
      return;
    }

    const start = input.selectionStart || messageText.length;
    const end = input.selectionEnd || messageText.length;
    const newText = messageText.substring(0, start) + emoji + messageText.substring(end);
    handleInputChange(newText);

    setTimeout(() => {
      input.focus();
      input.setSelectionRange(start + emoji.length, start + emoji.length);
    }, 10);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      const maxSizeBytes = 25 * 1024 * 1024; // 25 MB
      if (file.size > maxSizeBytes) {
        onError?.("Esse arquivo passa de 25 MB. Escolha um menor.");
        event.target.value = "";
        return;
      }
      if (onSendFile) {
        onSendFile(file, selectedTtl || undefined);
      }
    }
    event.target.value = "";
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;

    if (!messageText.trim()) return;

    if (editingMessage) {
      onSaveEdit?.(messageText.trim());
      return;
    }

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingStop?.();
    }

    setIsEmojiOpen(false);
    onSendMessage(event, selectedTtl || undefined);
  }

  const hasText = Boolean(messageText.trim());

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && (editingMessage || replyingToMessage)) {
      event.preventDefault();
      if (editingMessage) onCancelEdit?.();
      else onCancelReply?.();
      return;
    }
    // Com teclado, Enter envia e Shift+Enter quebra a linha. No celular, Enter quebra a linha.
    if (event.key === "Enter" && !event.shiftKey && !isTouch && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <div className="message-input-wrapper">
      {/* SELETOR DE EMOJIS */}
      <EmojiPicker
        isOpen={isEmojiOpen}
        onClose={() => setIsEmojiOpen(false)}
        onSelectEmoji={handleSelectEmoji}
      />

      {openMenu === "attach" && (
        <ActionMenu
          key="attach"
          label="Adicionar à mensagem"
          anchor={attachButtonRef.current}
          onClose={() => setOpenMenu(null)}
          items={[
            {
              id: "file",
              icon: "attach_file",
              label: "Foto ou arquivo",
              hint: "Até 25 MB",
              onSelect: () => fileInputRef.current?.click(),
            },
            {
              id: "ttl",
              icon: "timer",
              label: "Mensagem temporária",
              hint: "Some sozinha depois de um tempo",
              onSelect: () => setOpenMenu("ttl"),
            },
          ]}
        />
      )}

      {openMenu === "ttl" && (
        <ActionMenu
          key="ttl"
          label="Mensagem temporária"
          title="Apagar a mensagem depois de"
          anchor={attachButtonRef.current}
          onClose={() => setOpenMenu(null)}
          items={TTL_PRESETS.map((preset) => ({
            id: preset.label,
            icon: preset.seconds ? "timer" : "timer_off",
            label: preset.label,
            selected: selectedTtl === preset.seconds,
            onSelect: () => setSelectedTtl(preset.seconds),
          }))}
        />
      )}

      <div className="stitch-dock-container">
        {selectedTtl && !editingMessage && (
          <div className="input-ttl-active-banner">
            <div className="ttl-banner-info">
              <span className="material-symbols-outlined ttl-banner-icon" aria-hidden="true">timer</span>
              <span className="ttl-banner-text">
                As próximas mensagens somem depois de <strong>{getTtlLabel(selectedTtl)}</strong>
              </span>
            </div>
            <button
              type="button"
              className="reply-banner-close"
              onClick={() => setSelectedTtl(null)}
              aria-label="Desligar mensagem temporária"
            >
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
          </div>
        )}

        {/* BANNER DE RESPOSTA ATIVA */}
        {replyingToMessage && !editingMessage && (
          <div className="input-reply-banner">
            <div className="reply-banner-info">
              <span className="material-symbols-outlined reply-banner-icon">reply</span>
              <span className="reply-banner-sender">Respondendo a <strong className="reply-banner-name">{replyingToMessage.sender.name}</strong></span>
              <span className="reply-banner-divider">•</span>
              <span className="reply-banner-snippet">{getMessagePreview(replyingToMessage)}</span>
            </div>
            <button
              type="button"
              className="reply-banner-close"
              onClick={onCancelReply}
              title="Cancelar resposta"
              aria-label="Cancelar resposta"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        )}

        {/* BANNER DE EDIÇÃO ATIVA */}
        {editingMessage && (
          <div className="input-edit-banner">
            <div className="edit-banner-info">
              <span className="material-symbols-outlined edit-banner-icon">edit</span>
              <span className="edit-banner-title">Editando mensagem</span>
              <span className="edit-banner-divider">•</span>
              <span className="edit-banner-snippet">{editingMessage.content}</span>
            </div>
            <button
              type="button"
              className="edit-banner-close"
              onClick={onCancelEdit}
              title="Cancelar edição"
              aria-label="Cancelar edição"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        )}

        {/* INDICADOR DE UPLOAD EM ANDAMENTO */}
        {isUploading && (
          <div className="input-reply-banner" style={{ borderLeftColor: "#a855f7", background: "rgba(168, 85, 247, 0.08)" }}>
            <div className="upload-progress-chip">
              <div className="upload-spinner-ring" />
              <span>Enviando arquivo...</span>
            </div>
          </div>
        )}

        {/* GRAVADOR DE ÁUDIO */}
        {isRecording && !editingMessage ? (
          <VoiceRecorder
            isRecording={isRecording}
            onCancel={() => setIsRecording(false)}
            onError={onError}
            onSendVoiceNote={(blob, duration) => {
              setIsRecording(false);
              onSendVoiceNote?.(blob, duration, selectedTtl || undefined);
            }}
          />
        ) : (
          <form className="stitch-input-dock" onSubmit={handleSubmit}>
          {/* INPUT OCULTO DE ARQUIVOS */}
          {!editingMessage && (
            <input
              ref={fileInputRef}
              type="file"
              className="hidden-file-input"
              onChange={handleFileChange}
              disabled={disabled}
              accept="image/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
            />
          )}

          {!editingMessage && (
            <button
              ref={attachButtonRef}
              type="button"
              className="stitch-input-attach-btn"
              onClick={() => setOpenMenu("attach")}
              disabled={disabled}
              title="Anexar ou enviar mensagem temporária"
              aria-label="Anexar ou enviar mensagem temporária"
              aria-haspopup="dialog"
            >
              <span className="material-symbols-outlined" aria-hidden="true">add</span>
            </button>
          )}

          <textarea
            ref={inputRef}
            rows={1}
            className="stitch-input-field"
            placeholder={editingMessage ? "Edite sua mensagem" : "Escreva uma mensagem"}
            aria-label={editingMessage ? "Editar mensagem" : "Mensagem"}
            value={messageText}
            disabled={disabled}
            enterKeyHint={isTouch ? "enter" : "send"}
            onKeyDown={handleKeyDown}
            onChange={(event) => handleInputChange(event.target.value)}
          />

          <div className="stitch-input-deck">
            {/* No celular o teclado já tem emojis; o botão sai para o texto ter espaço. */}
            <button
              type="button"
              className={`stitch-deck-btn emoji-btn ${isEmojiOpen ? "active" : ""}`}
              onMouseDown={(event) => event.stopPropagation()}
              onClick={() => setIsEmojiOpen((prev) => !prev)}
              disabled={disabled}
              title="Emojis"
              aria-label="Emojis"
              aria-expanded={isEmojiOpen}
            >
              <span className="material-symbols-outlined" aria-hidden="true">sentiment_satisfied</span>
            </button>

            {editingMessage || hasText ? (
              <button
                type="submit"
                className="stitch-send-btn"
                disabled={disabled || !hasText}
                title={editingMessage ? "Salvar edição" : "Enviar"}
                aria-label={editingMessage ? "Salvar edição" : "Enviar mensagem"}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {editingMessage ? "check" : "send"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="stitch-mic-btn"
                disabled={disabled}
                onClick={() => setIsRecording(true)}
                title="Gravar áudio"
                aria-label="Gravar áudio"
              >
                <span className="material-symbols-outlined" aria-hidden="true">mic</span>
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  </div>
);
}


