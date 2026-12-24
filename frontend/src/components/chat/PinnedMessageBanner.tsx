import type { Conversation } from "../../services/api";
import { getMessagePreview } from "../../utils/chat-helpers";

type PinnedMessageBannerProps = {
  pinnedMessage: NonNullable<Conversation["pinnedMessage"]>;
  onJumpToMessage: (messageId: string) => void;
  onUnpin: () => void;
};

export function PinnedMessageBanner({ pinnedMessage, onJumpToMessage, onUnpin }: PinnedMessageBannerProps) {
  return (
    <aside className="stitch-pinned-banner" aria-label="Mensagem fixada">
      <button
        type="button"
        className="stitch-pinned-content"
        onClick={() => onJumpToMessage(pinnedMessage.id)}
        title="Ir para a mensagem fixada"
      >
        <span className="material-symbols-outlined" aria-hidden="true">push_pin</span>
        <span className="stitch-pinned-label">Fixada</span>
        <span className="stitch-pinned-snippet">{getMessagePreview(pinnedMessage)}</span>
      </button>

      <button type="button" className="stitch-pinned-unpin" onClick={onUnpin}>
        Desafixar
      </button>
    </aside>
  );
}
