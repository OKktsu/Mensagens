import { useState } from "react";
import { AtmosphereModal } from "../common/AtmosphereModal";
import { Brand } from "../common/Brand";

export type SidebarTab = "chats" | "friends" | "calls";

type SidebarHeaderProps = {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onOpenSearch: () => void;
  unreadChats: number;
  pendingRequests: number;
};

const TABS: Array<{ id: SidebarTab; label: string; icon: string }> = [
  { id: "chats", label: "Conversas", icon: "forum" },
  { id: "friends", label: "Amigos", icon: "group" },
  { id: "calls", label: "Chamadas", icon: "call" },
];

export function SidebarHeader({
  activeTab,
  onTabChange,
  onOpenSearch,
  unreadChats,
  pendingRequests,
}: SidebarHeaderProps) {
  const [isChoosingAtmosphere, setIsChoosingAtmosphere] = useState(false);

  return (
    <header className="sidebar-header-wrapper">
      <div className="sidebar-brand-row">
        <Brand />
        <button
          type="button"
          className="btn-icon"
          onClick={() => setIsChoosingAtmosphere(true)}
          aria-label="Escolher a atmosfera"
          title="Escolher a atmosfera"
        >
          <span className="material-symbols-outlined" aria-hidden="true">palette</span>
        </button>
        <button
          type="button"
          className="btn-icon"
          onClick={onOpenSearch}
          aria-label="Buscar mensagens e conversas"
          title="Buscar mensagens e conversas (Ctrl K)"
        >
          <span className="material-symbols-outlined" aria-hidden="true">search</span>
        </button>
      </div>

      <nav className="sidebar-tabs" aria-label="O que mostrar na lista">
        {TABS.map((tab) => {
          const count = tab.id === "chats" ? unreadChats : tab.id === "friends" ? pendingRequests : 0;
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
              {count > 0 && (
                <span
                  className="tab-badge"
                  aria-label={tab.id === "friends" ? `${count} pedidos de amizade` : `${count} não lidas`}
                >
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {isChoosingAtmosphere && <AtmosphereModal onClose={() => setIsChoosingAtmosphere(false)} />}
    </header>
  );
}
