import { useRef, useState } from "react";
import { ActionMenu } from "../common/ActionMenu";

export type SidebarTab = "chats" | "groups" | "calls";

type SidebarHeaderProps = {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onOpenCreateGroup: () => void;
  onOpenSearch: () => void;
  onOpenNewChat: () => void;
  onOpenFriendRequests: () => void;
  unreadChats: number;
  unreadGroups: number;
};

const TABS: Array<{ id: SidebarTab; label: string; icon: string }> = [
  { id: "chats", label: "Conversas", icon: "forum" },
  { id: "groups", label: "Grupos", icon: "groups" },
  { id: "calls", label: "Chamadas", icon: "call" },
];

export function SidebarHeader({
  activeTab,
  onTabChange,
  onOpenCreateGroup,
  onOpenSearch,
  onOpenNewChat,
  onOpenFriendRequests,
  unreadChats,
  unreadGroups,
}: SidebarHeaderProps) {
  const [isNewMenuOpen, setIsNewMenuOpen] = useState(false);
  const newButtonRef = useRef<HTMLButtonElement | null>(null);

  return (
    <header className="sidebar-header-wrapper">
      <div className="sidebar-search-row">
        <button type="button" className="sidebar-quick-search" onClick={onOpenSearch}>
          <span className="material-symbols-outlined" aria-hidden="true">search</span>
          <span className="quick-search-placeholder">Buscar no chat</span>
          <span className="quick-search-kbd" aria-hidden="true">Ctrl K</span>
        </button>

        <button
          ref={newButtonRef}
          type="button"
          className="sidebar-new-btn"
          onClick={() => setIsNewMenuOpen(true)}
          aria-label="Nova conversa ou grupo"
          aria-haspopup="dialog"
          title="Nova conversa ou grupo"
        >
          <span className="material-symbols-outlined" aria-hidden="true">add</span>
        </button>
      </div>

      <nav className="sidebar-tabs" aria-label="O que mostrar na lista">
        {TABS.map((tab) => {
          const unread = tab.id === "chats" ? unreadChats : tab.id === "groups" ? unreadGroups : 0;
          return (
            <button
              key={tab.id}
              type="button"
              className={`sidebar-tab-item ${activeTab === tab.id ? "active" : ""}`}
              aria-pressed={activeTab === tab.id}
              onClick={() => onTabChange(tab.id)}
            >
              <span className="material-symbols-outlined" aria-hidden="true">{tab.icon}</span>
              <span>{tab.label}</span>
              {unread > 0 && (
                <span className="tab-badge" aria-label={`${unread} não lidas`}>
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {isNewMenuOpen && (
        <ActionMenu
          label="Começar"
          anchor={newButtonRef.current}
          onClose={() => setIsNewMenuOpen(false)}
          items={[
            {
              id: "chat",
              icon: "chat",
              label: "Nova conversa",
              hint: "Encontre uma pessoa pelo nome ou e-mail",
              onSelect: onOpenNewChat,
            },
            {
              id: "group",
              icon: "group_add",
              label: "Novo grupo",
              hint: "Junte seus amigos numa conversa só",
              onSelect: onOpenCreateGroup,
            },
            {
              id: "requests",
              icon: "person_add",
              label: "Pedidos de amizade",
              hint: "Recebidos e enviados",
              onSelect: onOpenFriendRequests,
            },
          ]}
        />
      )}
    </header>
  );
}
