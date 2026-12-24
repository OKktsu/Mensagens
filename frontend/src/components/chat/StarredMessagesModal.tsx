import { useEffect, useState } from "react";
import { Conversation, getStarredMessages, Message } from "../../services/api";
import { formatListTime, getConversationTitle, getMessagePreview } from "../../utils/chat-helpers";
import { Modal } from "../common/Modal";

type StarredMessagesModalProps = {
  token: string;
  conversations: Conversation[];
  currentUserId: string;
  onSelect: (conversationId: string, messageId: string) => void;
  onClose: () => void;
};

export function StarredMessagesModal({
  token,
  conversations,
  currentUserId,
  onSelect,
  onClose,
}: StarredMessagesModalProps) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getStarredMessages(token)
      .then((response) => setMessages(response.messages))
      .catch((caughtError: Error) => setError(caughtError.message));
  }, [token]);

  return (
    <Modal title="Mensagens favoritas" onClose={onClose}>
      {error && <p className="friend-error" role="alert">{error}</p>}
      {!messages && !error && <p className="friend-empty">Carregando...</p>}
      {messages?.length === 0 && (
        <p className="friend-empty">
          Nada guardado ainda. Abra o menu de uma mensagem e escolha Favoritar para achar ela aqui depois.
        </p>
      )}
      <ul className="starred-list">
        {messages?.map((message) => {
          const conversation = conversations.find((item) => item.id === message.conversationId);
          return (
            <li key={message.id}>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (message.conversationId) onSelect(message.conversationId, message.id);
                }}
              >
                <small>
                  {message.sender.id === currentUserId ? "Você" : message.sender.name}
                  {conversation && ` em ${getConversationTitle(conversation, currentUserId)}`}
                  {`, ${formatListTime(message.createdAt)}`}
                </small>
                <span>{getMessagePreview(message)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
