import { useState } from "react";
import { ActionMenu, ActionMenuItem } from "../common/ActionMenu";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏", "🔥", "🚀"];

type MessageActionsProps = {
  anchor: HTMLElement | null;
  /** "react" mostra só as reações; "all" mostra também as ações. */
  mode: "react" | "all";
  myReactions: Set<string>;
  text?: string;
  isMine: boolean;
  isPinned: boolean;
  isStarred: boolean;
  canEdit: boolean;
  onReaction: (emoji: string) => void;
  onReply: () => void;
  onForward: () => void;
  onTogglePin: () => void;
  onToggleStar: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
};

export function MessageActions({
  anchor,
  mode,
  myReactions,
  text,
  isMine,
  isPinned,
  isStarred,
  canEdit,
  onReaction,
  onReply,
  onForward,
  onTogglePin,
  onToggleStar,
  onEdit,
  onDelete,
  onClose,
}: MessageActionsProps) {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  if (isConfirmingDelete) {
    return (
      <ActionMenu
        label="Apagar mensagem"
        title="Apagar para todos? Não dá para desfazer."
        anchor={anchor}
        onClose={onClose}
        items={[
          { id: "confirm", icon: "delete", label: "Apagar mensagem", danger: true, onSelect: onDelete },
          { id: "cancel", icon: "close", label: "Cancelar", onSelect: onClose },
        ]}
      />
    );
  }

  const items: ActionMenuItem[] = [];
  if (mode === "all") {
    items.push({ id: "reply", icon: "reply", label: "Responder", onSelect: onReply });
    if (text) {
      items.push({
        id: "copy",
        icon: "content_copy",
        label: "Copiar texto",
        onSelect: () => {
          navigator.clipboard?.writeText(text).catch(() => {});
        },
      });
    }
    items.push(
      { id: "forward", icon: "forward", label: "Encaminhar", onSelect: onForward },
      {
        id: "pin",
        icon: isPinned ? "keep_off" : "push_pin",
        label: isPinned ? "Desafixar da conversa" : "Fixar na conversa",
        onSelect: onTogglePin,
      },
      {
        id: "star",
        icon: "star",
        label: isStarred ? "Tirar dos favoritos" : "Favoritar",
        onSelect: onToggleStar,
      },
    );
    if (canEdit) {
      items.push({ id: "edit", icon: "edit", label: "Editar", onSelect: onEdit });
    }
    if (isMine) {
      items.push({
        id: "delete",
        icon: "delete",
        label: "Apagar",
        danger: true,
        keepOpen: true,
        onSelect: () => setIsConfirmingDelete(true),
      });
    }
  }

  return (
    <ActionMenu
      label={mode === "react" ? "Reagir à mensagem" : "Ações da mensagem"}
      anchor={anchor}
      onClose={onClose}
      items={items}
      header={
        <div className={`action-menu-reactions ${items.length > 0 ? "has-items" : ""}`}>
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className={myReactions.has(emoji) ? "reacted" : ""}
              aria-label={`Reagir com ${emoji}`}
              aria-pressed={myReactions.has(emoji)}
              onClick={() => {
                onClose();
                onReaction(emoji);
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      }
    />
  );
}
