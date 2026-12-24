import { FormEvent, useState } from "react";
import type { Conversation, Message } from "../../services/api";
import { ChatHeader } from "./ChatHeader";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { GroupCallBanner } from "./GroupCallBanner";
import { PinnedMessageBanner } from "./PinnedMessageBanner";
import { ChatDetailsSidebar } from "./ChatDetailsSidebar";

type ChatPanelProps = {
  selectedConversation: Conversation | null;
  currentUserId: string;
  error: string;
  messages: Message[];
  messageText: string;
  typingText?: string | null;
  isOnline?: boolean;
  onlineUserIds?: Set<string>;
  recipientLastReadAt?: string | null;
  replyingToMessage?: Message | null;
  onCancelReply?: () => void;
  editingMessage?: Message | null;
  onCancelEdit?: () => void;
  onSaveEdit?: (newContent: string) => void;
  onReply?: (message: Message) => void;
  onForward?: (message: Message) => void;
  onEdit?: (message: Message) => void;
  onDelete?: (messageId: string) => void;
  onReaction?: (messageId: string, emoji: string) => void;
  onToggleStar?: (messageId: string) => void;
  onPin?: (messageId: string) => void;
  onUnpin?: () => void;
  activeGroupCallBanner?: {
    isActive: boolean;
    callType: "audio" | "video";
    participantCount: number;
    initiatorName: string;
  };
  onJoinGroupCall?: () => void;
  onStartVoiceCall?: () => void;
  onStartVideoCall?: () => void;
  onSendFile?: (file: File, ttl?: number) => void;
  onSendVoiceNote?: (audioBlob: Blob, duration: number, ttl?: number) => void;
  token?: string | null;
  onImageClick?: (url: string) => void;
  onPdfClick?: (url: string, fileName?: string) => void;
  onUserClick?: (user: import("../../services/api").User) => void;
  onRenameGroup: (title: string) => Promise<void>;
  onAddPeople: () => void;
  onLeaveGroup: () => Promise<void>;
  onMessageChange: (text: string) => void;
  onSendMessage: (event: FormEvent<HTMLFormElement>, ttl?: number) => void;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
  isLoadingMessages?: boolean;
  isUploading?: boolean;
  hasMoreMessages?: boolean;
  isLoadingMoreMessages?: boolean;
  onLoadMoreMessages?: () => void;
  onRetryMessage?: (message: Message) => void;
  onBack?: () => void;
  onDismissError?: () => void;
  onInputError?: (message: string) => void;
  onSearchInConversation?: () => void;
};

export function ChatPanel({
  selectedConversation,
  currentUserId,
  error,
  messages,
  messageText,
  typingText,
  isOnline,
  onlineUserIds,
  recipientLastReadAt,
  isLoadingMessages = false,
  isUploading = false,
  hasMoreMessages = false,
  isLoadingMoreMessages = false,
  onLoadMoreMessages,
  replyingToMessage,
  onCancelReply,
  editingMessage,
  onCancelEdit,
  onSaveEdit,
  onReply,
  onForward,
  onEdit,
  onDelete,
  onReaction,
  onToggleStar,
  onPin,
  onUnpin,
  activeGroupCallBanner,
  onJoinGroupCall,
  onStartVoiceCall,
  onStartVideoCall,
  onSendFile,
  onSendVoiceNote,
  token,
  onImageClick,
  onPdfClick,
  onUserClick,
  onRenameGroup,
  onAddPeople,
  onLeaveGroup,
  onMessageChange,
  onSendMessage,
  onTypingStart,
  onTypingStop,
  onRetryMessage,
  onBack,
  onDismissError,
  onInputError,
  onSearchInConversation,
}: ChatPanelProps) {
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const handleJumpToMessage = (messageId: string) => {
    const el = document.getElementById(`message-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("highlight-pulse");
      setTimeout(() => {
        el.classList.remove("highlight-pulse");
      }, 1500);
    }
  };

  return (
    <div className="chat-panel-layout">
      <section className="chat-panel" aria-label="Conversa aberta">
        <ChatHeader
          conversation={selectedConversation}
          currentUserId={currentUserId}
          typingText={typingText}
          isOnline={isOnline}
          onlineUserIds={onlineUserIds}
          onStartVoiceCall={onStartVoiceCall}
          onStartVideoCall={onStartVideoCall}
          onSearch={onSearchInConversation}
          isDetailsOpen={isDetailsOpen}
          onToggleDetails={() => setIsDetailsOpen((prev) => !prev)}
          onBack={onBack}
        />

        {/* BANNER DE MENSAGEM FIXADA */}
        {selectedConversation?.pinnedMessage && onUnpin && (
          <PinnedMessageBanner
            pinnedMessage={selectedConversation.pinnedMessage}
            onJumpToMessage={handleJumpToMessage}
            onUnpin={onUnpin}
          />
        )}

        {activeGroupCallBanner && activeGroupCallBanner.isActive && onJoinGroupCall && (
          <GroupCallBanner
            callType={activeGroupCallBanner.callType}
            participantCount={activeGroupCallBanner.participantCount}
            initiatorName={activeGroupCallBanner.initiatorName}
            onJoin={onJoinGroupCall}
          />
        )}

        {error && (
          <p className="inline-error" role="alert">
            <span>{error}</span>
            {onDismissError && (
              <button type="button" onClick={onDismissError} aria-label="Fechar aviso">
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            )}
          </p>
        )}

        <MessageList
          messages={messages}
          conversation={selectedConversation}
          currentUserId={currentUserId}
          recipientLastReadAt={recipientLastReadAt}
          pinnedMessageId={selectedConversation?.pinnedMessageId}
          typingText={typingText}
          token={token}
          isLoading={isLoadingMessages}
          hasMore={hasMoreMessages}
          isLoadingMore={isLoadingMoreMessages}
          onLoadMore={onLoadMoreMessages}
          onImageClick={onImageClick}
          onPdfClick={onPdfClick}
          onReply={onReply}
          onForward={onForward}
          onEdit={onEdit}
          onDelete={onDelete}
          onReaction={onReaction}
          onToggleStar={onToggleStar}
          onPin={onPin}
          onUnpin={onUnpin}
          onUserClick={onUserClick}
          onRetryMessage={onRetryMessage}
        />

        {selectedConversation && <MessageInput
          key={selectedConversation.id}
          messageText={messageText}
          onMessageChange={onMessageChange}
          onSendMessage={onSendMessage}
          onSendFile={onSendFile}
          onSendVoiceNote={onSendVoiceNote}
          onTypingStart={onTypingStart}
          onTypingStop={onTypingStop}
          replyingToMessage={replyingToMessage}
          onCancelReply={onCancelReply}
          editingMessage={editingMessage}
          onCancelEdit={onCancelEdit}
          onSaveEdit={onSaveEdit}
          onError={onInputError}
          disabled={isUploading}
          isUploading={isUploading}
        />}
      </section>

      {/* BACKDROP FLUTUANTE PARA TABLET / CELULAR */}
      {isDetailsOpen && (
        <div
          className="chat-details-backdrop"
          onClick={() => setIsDetailsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 3ª COLUNA LATERAL DE INFORMAÇÕES, MÍDIAS, ARQUIVOS, LINKS E FIXADAS */}
      <ChatDetailsSidebar
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        conversation={selectedConversation}
        currentUserId={currentUserId}
        messages={messages}
        onlineUserIds={onlineUserIds}
        onStartVoiceCall={onStartVoiceCall}
        onStartVideoCall={onStartVideoCall}
        onImageClick={onImageClick}
        onPdfClick={onPdfClick}
        onJumpToMessage={handleJumpToMessage}
        onUserClick={onUserClick}
        onRenameGroup={onRenameGroup}
        onAddPeople={onAddPeople}
        onLeaveGroup={onLeaveGroup}
      />
    </div>
  );
}




