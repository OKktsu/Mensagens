import { useMemo } from "react";
import type { Conversation, CallRecord, AuthUser } from "../../services/api";
import { isGroupConversation } from "../../utils/chat-helpers";
import { SidebarHeader, SidebarTab } from "./SidebarHeader";
import { ConversationList } from "./ConversationList";
import { CallList } from "./CallList";
import { ProfileDock } from "./ProfileDock";

type SidebarProps = {
  conversations: Conversation[];
  selectedConversationId: string | null;
  currentUserId: string;
  currentUser: AuthUser;
  typingMap?: Record<string, string[]>;
  onlineUserIds?: Set<string>;
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  calls: CallRecord[];
  isLoading?: boolean;
  loadError?: string;
  onRetryLoad?: () => void;
  onStartVoiceCall: (userId: string, userName: string, conversationId?: string) => void;
  onStartVideoCall: (userId: string, userName: string, conversationId?: string) => void;
  onSelectConversation: (conversationId: string) => void;
  onLogout: () => void;
  onOpenCreateGroup: () => void;
  onOpenSearch: () => void;
  onOpenNewChat: () => void;
  pendingRequestCount?: number;
  onOpenFriendRequests: () => void;
  onOpenProfile: () => void;
  isMicMuted: boolean;
  isAudioMuted: boolean;
  isVideoOff: boolean;
  isInCall: boolean;
  onToggleMic: () => void;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
};

export function Sidebar({
  conversations,
  selectedConversationId,
  currentUserId,
  currentUser,
  typingMap,
  onlineUserIds,
  activeTab,
  onTabChange,
  calls,
  isLoading = false,
  loadError,
  onRetryLoad,
  onStartVoiceCall,
  onStartVideoCall,
  onSelectConversation,
  onLogout,
  onOpenCreateGroup,
  onOpenSearch,
  onOpenNewChat,
  pendingRequestCount = 0,
  onOpenFriendRequests,
  onOpenProfile,
  isMicMuted,
  isAudioMuted,
  isVideoOff,
  isInCall,
  onToggleMic,
  onToggleAudio,
  onToggleVideo,
}: SidebarProps) {
  // As abas mostram mensagens não lidas, não o total de conversas.
  const { unreadChats, unreadGroups } = useMemo(() => {
    let all = 0;
    let groups = 0;
    for (const conversation of conversations) {
      const unread = conversation.unreadCount ?? 0;
      all += unread;
      if (isGroupConversation(conversation)) groups += unread;
    }
    return { unreadChats: all, unreadGroups: groups };
  }, [conversations]);

  return (
    <aside className="sidebar" aria-label="Conversas">
      <SidebarHeader
        activeTab={activeTab}
        onTabChange={onTabChange}
        onOpenCreateGroup={onOpenCreateGroup}
        onOpenSearch={onOpenSearch}
        onOpenNewChat={onOpenNewChat}
        onOpenFriendRequests={onOpenFriendRequests}
        unreadChats={unreadChats}
        unreadGroups={unreadGroups}
      />

      {pendingRequestCount > 0 && (
        <button type="button" className="sidebar-requests-notice" onClick={onOpenFriendRequests}>
          <span className="material-symbols-outlined" aria-hidden="true">person_add</span>
          <span>{pendingRequestCount === 1 ? "1 pedido de amizade" : `${pendingRequestCount} pedidos de amizade`}</span>
          <span className="sidebar-requests-notice-action">Ver</span>
        </button>
      )}

      {activeTab === "calls" ? (
        <CallList
          calls={calls}
          currentUserId={currentUserId}
          onStartVoiceCall={onStartVoiceCall}
          onStartVideoCall={onStartVideoCall}
        />
      ) : (
        <ConversationList
          conversations={conversations}
          selectedConversationId={selectedConversationId}
          currentUserId={currentUserId}
          typingMap={typingMap}
          onlineUserIds={onlineUserIds}
          groupsOnly={activeTab === "groups"}
          isLoading={isLoading}
          loadError={loadError}
          onRetryLoad={onRetryLoad}
          onSelectConversation={onSelectConversation}
          onOpenCreateGroup={onOpenCreateGroup}
          onOpenNewChat={onOpenNewChat}
        />
      )}

      <ProfileDock
        currentUser={currentUser}
        onLogout={onLogout}
        onOpenProfile={onOpenProfile}
        isMicMuted={isMicMuted}
        isAudioMuted={isAudioMuted}
        isVideoOff={isVideoOff}
        isInCall={isInCall}
        onToggleMic={onToggleMic}
        onToggleAudio={onToggleAudio}
        onToggleVideo={onToggleVideo}
      />
    </aside>
  );
}
