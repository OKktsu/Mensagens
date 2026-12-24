import { ComponentProps, useMemo } from "react";
import type { Conversation, CallRecord, AuthUser } from "../../services/api";
import { SidebarHeader, SidebarTab } from "./SidebarHeader";
import { ConversationList } from "./ConversationList";
import { CallList } from "./CallList";
import { FriendsPanel } from "./FriendsPanel";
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
  onOpenStarred: () => void;
  friendsPanel: ComponentProps<typeof FriendsPanel>;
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
  onOpenStarred,
  friendsPanel,
  onOpenProfile,
  isMicMuted,
  isAudioMuted,
  isVideoOff,
  isInCall,
  onToggleMic,
  onToggleAudio,
  onToggleVideo,
}: SidebarProps) {
  // A aba mostra mensagens não lidas, não o total de conversas.
  const unreadChats = useMemo(
    () => conversations.reduce((total, conversation) => total + (conversation.unreadCount ?? 0), 0),
    [conversations],
  );

  return (
    <aside className="sidebar" aria-label="Conversas">
      <SidebarHeader
        activeTab={activeTab}
        onTabChange={onTabChange}
        onOpenSearch={onOpenSearch}
        unreadChats={unreadChats}
        pendingRequests={friendsPanel.receivedRequests.length}
      />

      {activeTab === "friends" ? (
        <FriendsPanel {...friendsPanel} />
      ) : activeTab === "calls" ? (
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
          isLoading={isLoading}
          loadError={loadError}
          onRetryLoad={onRetryLoad}
          onSelectConversation={onSelectConversation}
          onOpenCreateGroup={onOpenCreateGroup}
          onOpenFriends={() => onTabChange("friends")}
        />
      )}

      <ProfileDock
        currentUser={currentUser}
        onLogout={onLogout}
        onOpenProfile={onOpenProfile}
        onOpenStarred={onOpenStarred}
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
