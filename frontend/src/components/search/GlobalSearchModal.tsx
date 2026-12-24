import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import type {
  SearchCategory,
  SearchConversationResult,
  SearchMessageResult,
  SearchUserResult,
} from "../../services/api";
import { searchGlobal } from "../../services/api";
import { formatListTime, withoutAccents } from "../../utils/chat-helpers";
import { Avatar } from "../common/Avatar";

/** Por onde a busca começa: tudo, só pessoas (nova conversa) ou dentro da conversa aberta. */
export type SearchStart = "all" | "conversation";

type GlobalSearchModalProps = {
  startWith?: SearchStart;
  isOpen: boolean;
  onClose: () => void;
  token?: string | null;
  onSelectConversation?: (conversationId: string) => void;
  onSelectMessage?: (conversationId: string, messageId: string) => void;
  onSelectUser?: (user: { id: string; name: string; email: string }) => void;
  onOpenCreateGroup?: () => void;
  onOpenProfileSettings?: () => void;
  onOpenFriends?: () => void;
  activeConversationId?: string | null;
  onlineUserIds?: Set<string>;
};

const CATEGORIES: Array<{ id: SearchCategory; label: string; icon: string }> = [
  { id: "all", label: "Tudo", icon: "search" },
  { id: "conversations", label: "Conversas", icon: "forum" },
  { id: "users", label: "Pessoas", icon: "person" },
  { id: "messages", label: "Mensagens", icon: "chat" },
  { id: "media", label: "Mídias", icon: "photo_library" },
  { id: "links", label: "Links", icon: "link" },
  { id: "files", label: "Arquivos", icon: "description" },
];

function highlightText(text: string, query: string) {
  if (!query.trim()) return text;
  const cleanQuery = query.replace(/^[@#!]/, "").trim();
  if (!cleanQuery) return text;

  const target = withoutAccents(cleanQuery);
  const plainText = withoutAccents(text);
  const parts = [];
  let from = 0;

  for (let at = plainText.indexOf(target); at !== -1; at = plainText.indexOf(target, from)) {
    parts.push(
      text.slice(from, at),
      <mark key={at} className="search-highlight">
        {text.slice(at, at + target.length)}
      </mark>,
    );
    from = at + target.length;
  }

  return [...parts, text.slice(from)];
}

type UnifiedItem =
  | { type: "action"; id: string; title: string; subtitle: string; icon: string; onAction: () => void }
  | { type: "conversation"; id: string; data: SearchConversationResult }
  | { type: "user"; id: string; data: SearchUserResult }
  | { type: "message"; id: string; data: SearchMessageResult };

export function GlobalSearchModal({
  startWith = "all",
  isOpen,
  onClose,
  token,
  onSelectConversation,
  onSelectMessage,
  onSelectUser,
  onOpenCreateGroup,
  onOpenProfileSettings,
  onOpenFriends,
  activeConversationId,
  onlineUserIds,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SearchCategory>("all");
  const [inActiveConvOnly, setInActiveConvOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [conversations, setConversations] = useState<SearchConversationResult[]>([]);
  const [messages, setMessages] = useState<SearchMessageResult[]>([]);
  const [users, setUsers] = useState<SearchUserResult[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultsContainerRef = useRef<HTMLDivElement | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Ações rápidas disponíveis
  const quickActions = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      subtitle: string;
      icon: string;
      keywords: string[];
      onAction: () => void;
    }> = [
      {
        id: "create-group",
        title: "Novo grupo",
        subtitle: "Junte seus amigos numa conversa só",
        icon: "group_add",
        keywords: ["criar", "novo", "grupo"],
        onAction: () => {
          onClose();
          onOpenCreateGroup?.();
        },
      },
      {
        id: "edit-profile",
        title: "Editar perfil",
        subtitle: "Foto, capa, bio e status",
        icon: "account_circle",
        keywords: ["perfil", "editar", "foto", "banner", "status", "bio", "conta"],
        onAction: () => {
          onClose();
          onOpenProfileSettings?.();
        },
      },
      {
        id: "friends",
        title: "Adicionar amigo",
        subtitle: "Pedidos recebidos, enviados e sua lista",
        icon: "person_add",
        keywords: ["amigos", "pedido", "convite", "adicionar", "contato"],
        onAction: () => {
          onClose();
          onOpenFriends?.();
        },
      },
    ];

    if (!query.trim()) {
      return list;
    }

    const clean = query.toLowerCase().replace(/^[@#!]/, "").trim();
    return list.filter((act) =>
      act.title.toLowerCase().includes(clean) ||
      act.keywords.some((k) => k.includes(clean))
    );
  }, [query, onClose, onOpenCreateGroup, onOpenProfileSettings, onOpenFriends]);

  // Lista unificada para navegação por teclado (↑ ↓ Enter)
  const unifiedItems = useMemo<UnifiedItem[]>(() => {
    const list: UnifiedItem[] = [];

    // Se estiver na aba "Tudo" e houver ações correspondentes
    if (category === "all" && quickActions.length > 0 && (!inActiveConvOnly || !query.trim())) {
      for (const act of quickActions) {
        list.push({
          type: "action",
          id: `act-${act.id}`,
          title: act.title,
          subtitle: act.subtitle,
          icon: act.icon,
          onAction: act.onAction,
        });
      }
    }

    // Conversas
    if (category === "all" || category === "conversations") {
      for (const c of conversations) {
        list.push({ type: "conversation", id: `conv-${c.id}`, data: c });
      }
    }

    // Pessoas
    if (category === "all" || category === "users") {
      for (const u of users) {
        list.push({ type: "user", id: `user-${u.id}`, data: u });
      }
    }

    // Mensagens, Mídias, Links, Arquivos
    if (category !== "users" && category !== "conversations") {
      for (const m of messages) {
        list.push({ type: "message", id: `msg-${m.id}`, data: m });
      }
    }

    return list;
  }, [category, quickActions, conversations, users, messages, inActiveConvOnly, query]);

  // Foca no input e limpa dados ao abrir
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setCategory(startWith === "conversation" ? "messages" : "all");
      setInActiveConvOnly(startWith === "conversation" && Boolean(activeConversationId));
      setSelectedIndex(0);
      setLoading(true);

      // Carrega conversas recentes no estado inicial vazio
      if (token) {
        searchGlobal(token, "", "all")
          .then((res) => {
            setConversations(res.results.conversations || []);
            setUsers(res.results.users || []);
            setMessages([]);
            setSelectedIndex(0);
          })
          .catch(() => {
            setConversations([]);
            setUsers([]);
            setMessages([]);
          })
          .finally(() => setLoading(false));
      }

      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen, token]);

  // Busca debounced (200ms) ao digitar ou mudar de categoria/escopo
  useEffect(() => {
    if (!isOpen || !token) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setLoading(true);

    debounceTimerRef.current = setTimeout(() => {
      const convId = inActiveConvOnly && activeConversationId ? activeConversationId : undefined;
      searchGlobal(token, query, category, convId)
        .then((res) => {
          setConversations(res.results.conversations || []);
          setUsers(res.results.users || []);
          setMessages(res.results.messages || []);
          setSelectedIndex(0);
        })
        .catch(() => {
          setConversations([]);
          setUsers([]);
          setMessages([]);
        })
        .finally(() => {
          setLoading(false);
        });
    }, 200);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, category, inActiveConvOnly, isOpen, token, activeConversationId]);

  // Auto-scroll para manter o item selecionado visível no viewport
  useEffect(() => {
    if (!resultsContainerRef.current) return;
    const selectedEl = resultsContainerRef.current.querySelector(
      `[data-search-index="${selectedIndex}"]`,
    ) as HTMLElement | null;

    if (selectedEl) {
      selectedEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [selectedIndex]);

  // Executa o item selecionado
  const handleExecuteItem = useCallback((item: UnifiedItem) => {
    if (item.type === "action") {
      item.onAction();
    } else if (item.type === "conversation") {
      onSelectConversation?.(item.data.id);
      onClose();
    } else if (item.type === "user") {
      onSelectUser?.(item.data);
      onClose();
    } else if (item.type === "message") {
      onSelectMessage?.(item.data.conversationId, item.data.id);
      onClose();
    }
  }, [onSelectConversation, onSelectUser, onSelectMessage, onClose]);

  // Navegação por teclado
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      // Tab para alternar abas de categoria
      if (e.key === "Tab") {
        e.preventDefault();
        const currentIndex = CATEGORIES.findIndex((c) => c.id === category);
        const nextIndex = e.shiftKey
          ? (currentIndex - 1 + CATEGORIES.length) % CATEGORIES.length
          : (currentIndex + 1) % CATEGORIES.length;
        setCategory(CATEGORIES[nextIndex].id);
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < unifiedItems.length - 1 ? prev + 1 : 0));
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : unifiedItems.length - 1));
        return;
      }

      if (e.key === "Enter" && unifiedItems.length > 0) {
        e.preventDefault();
        const selected = unifiedItems[selectedIndex];
        if (selected) {
          handleExecuteItem(selected);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, unifiedItems, selectedIndex, onClose, handleExecuteItem, category]);

  if (!isOpen) return null;

  const placeholder =
    category === "users"
      ? "Nome ou e-mail da pessoa"
      : inActiveConvOnly
        ? "Buscar nesta conversa"
        : "Buscar pessoa ou mensagem";
  const isWaitingForScopedQuery = inActiveConvOnly && !query.trim();

  let currentIndexTracker = 0;

  return (
    <div className="search-modal-backdrop" onClick={onClose}>
      <div className="search-modal-container" onClick={(e) => e.stopPropagation()}>
        {/* BARRA DE BUSCA PRINCIPAL */}
        <div className="search-input-box">
          <span className="search-input-icon flex items-center justify-center">
            <span className="material-symbols-outlined">search</span>
          </span>

          <input
            ref={inputRef}
            type="text"
            className="search-main-input"
            placeholder={placeholder}
            aria-label={placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          {loading && <div className="search-spinner" />}

          {query && !loading && (
            <button
              type="button"
              className="search-clear-btn flex items-center justify-center"
              onClick={() => setQuery("")}
              title="Limpar busca"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          )}

          <button type="button" className="search-close-btn" onClick={onClose}>Fechar</button>
        </div>

        {/* ABAS DE CATEGORIAS */}
        <div className="search-categories-row">
          <div className="search-tabs-list">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`search-tab-pill ${category === cat.id ? "active" : ""}`}
                onClick={() => setCategory(cat.id)}
              >
                <span className="material-symbols-outlined">{cat.icon}</span>
                <span className="tab-label">{cat.label}</span>
              </button>
            ))}
          </div>

          {/* CHECKBOX DE FILTRAR NA CONVERSA ATUAL */}
          {activeConversationId && (
            <label className="search-scope-toggle">
              <input
                type="checkbox"
                checked={inActiveConvOnly}
                onChange={(e) => setInActiveConvOnly(e.target.checked)}
              />
              <span>Apenas nesta conversa</span>
            </label>
          )}
        </div>

        {/* LISTA DE RESULTADOS / QUICK SWITCHER */}
        <div className="search-results-viewport" ref={resultsContainerRef}>
          {/* SKELETON DURANTE A BUSCA */}
          {loading && (
            <div className="search-skeleton-list" aria-busy="true" aria-label="Buscando resultados...">
              {[1, 2, 3, 4].map((n) => (
                <div key={`search-skel-${n}`} className="search-skeleton-item">
                  <div className="search-skeleton-avatar" />
                  <div className="search-skeleton-info">
                    <div className="search-skeleton-title" style={{ width: n % 2 === 0 ? "110px" : "150px" }} />
                    <div className="search-skeleton-sub" style={{ width: n % 2 === 0 ? "220px" : "170px" }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {isWaitingForScopedQuery && !loading && (
            <div className="search-empty-state">
              <span className="material-symbols-outlined text-4xl text-zinc-500 mb-2">manage_search</span>
              <p className="empty-title">Buscar nesta conversa</p>
              <p className="empty-desc">Digite uma palavra para achar mensagens, links e arquivos daqui.</p>
            </div>
          )}

          {/* ESTADO VAZIO: NENHUM RESULTADO */}
          {query.trim() && !loading && unifiedItems.length === 0 && (
            <div className="search-empty-state">
              <span className="material-symbols-outlined text-4xl text-zinc-500 mb-2">search_off</span>
              <p className="empty-title">Nenhum resultado encontrado</p>
              <p className="empty-desc">
                Nada para "<strong>{query}</strong>". Confira a escrita ou tente uma palavra mais curta.
              </p>
            </div>
          )}

          {/* 1. SEÇÃO DE AÇÕES RÁPIDAS */}
          {category === "all" && quickActions.length > 0 && (!inActiveConvOnly || !query.trim()) && (
            <div className="search-section">
              <div className="search-section-header">
                <span className="section-title flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-purple-400">bolt</span>
                  <span>Atalhos</span>
                </span>
              </div>
              <div className="search-section-items">
                {quickActions.map((act) => {
                  const itemIndex = currentIndexTracker++;
                  const isSelected = selectedIndex === itemIndex;
                  return (
                    <div
                      key={`action-${act.id}`}
                      data-search-index={itemIndex}
                      className={`search-result-item action-item ${isSelected ? "selected" : ""}`}
                      onClick={() => handleExecuteItem({
                        type: "action",
                        id: `act-${act.id}`,
                        title: act.title,
                        subtitle: act.subtitle,
                        icon: act.icon,
                                      onAction: act.onAction,
                      })}
                    >
                      <div className="search-item-avatar action-icon flex items-center justify-center">
                        <span className="material-symbols-outlined text-purple-400">{act.icon}</span>
                      </div>
                      <div className="search-item-info">
                        <strong className="search-item-title">{highlightText(act.title, query)}</strong>
                        <span className="search-item-sub">{act.subtitle}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. SEÇÃO DE CONVERSAS */}
          {(category === "all" || category === "conversations") && conversations.length > 0 && (
            <div className="search-section">
              <div className="search-section-header">
                <span className="section-title flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-cyan-400">
                    {query.trim() ? "forum" : "schedule"}
                  </span>
                  <span>
                    {!query.trim() ? "Conversas recentes" : "Conversas"}
                  </span>
                </span>
              </div>
              <div className="search-section-items">
                {conversations.map((conv) => {
                  const itemIndex = currentIndexTracker++;
                  const isSelected = selectedIndex === itemIndex;
                  return (
                    <div
                      key={`conv-${conv.id}`}
                      data-search-index={itemIndex}
                      className={`search-result-item conv-item ${isSelected ? "selected" : ""}`}
                      onClick={() => handleExecuteItem({ type: "conversation", id: `conv-${conv.id}`, data: conv })}
                    >
                      <div className="search-item-avatar-wrap">
                        <Avatar name={conv.title} src={conv.avatarUrl} isGroup={conv.isGroup} size="normal" />
                      </div>

                      <div className="search-item-info">
                        <div className="search-item-top">
                          <strong className="search-item-title">{highlightText(conv.title, query)}</strong>
                          {conv.isGroup && (
                            <span className="search-item-chip">{conv.memberCount} pessoas</span>
                          )}
                          <span className="search-item-time">{formatListTime(conv.updatedAt)}</span>
                        </div>
                        <span className="search-item-sub">
                          {conv.lastMessage ? (
                            `${conv.lastMessage.senderName}: ${conv.lastMessage.type === "image" ? "Foto" : conv.lastMessage.type === "file" ? "Arquivo" : conv.lastMessage.content}`
                          ) : (
                            "Nenhuma mensagem ainda"
                          )}
                        </span>
                      </div>

                      <span className="action-hint flex items-center gap-1">
                        <span>Abrir</span>
                        <span className="material-symbols-outlined">arrow_forward</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. SEÇÃO DE PESSOAS */}
          {(category === "all" || category === "users") && users.length > 0 && (
            <div className="search-section">
              <div className="search-section-header">
                <span className="section-title flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-purple-400">person</span>
                  <span>Pessoas</span>
                </span>
              </div>
              <div className="search-section-items">
                {users.map((user) => {
                  const itemIndex = currentIndexTracker++;
                  const isSelected = selectedIndex === itemIndex;
                  const isOnline = onlineUserIds ? onlineUserIds.has(user.id) : false;

                  return (
                    <div
                      key={`user-${user.id}`}
                      data-search-index={itemIndex}
                      className={`search-result-item user-item ${isSelected ? "selected" : ""}`}
                      onClick={() => handleExecuteItem({ type: "user", id: `user-${user.id}`, data: user })}
                    >
                      <div className="search-item-avatar-wrap">
                        <Avatar name={user.name} src={user.avatarUrl} isOnline={isOnline} size="normal" />
                      </div>

                      <div className="search-item-info">
                        <div className="search-item-top">
                          <strong className="search-item-title">{highlightText(user.name, query)}</strong>
                          {user.customStatus && (
                            <span className="search-user-status-pill">
                              {user.statusEmoji && <span className="status-emoji">{user.statusEmoji}</span>}
                              <span>{highlightText(user.customStatus, query)}</span>
                            </span>
                          )}
                        </div>
                        <span className="search-item-sub user-email">{highlightText(user.email, query)}</span>
                      </div>

                      <span className="action-hint flex items-center gap-1">
                        <span>
                          {user.relationship === "FRIEND"
                            ? "Conversar"
                            : user.relationship === "INCOMING_REQUEST"
                              ? "Aceitar pedido"
                              : user.relationship === "OUTGOING_REQUEST"
                                ? "Pedido enviado"
                                : "Adicionar"}
                        </span>
                        <span className="material-symbols-outlined">
                          {user.relationship === "FRIEND" ? "arrow_forward" : "person_add"}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. SEÇÃO DE MENSAGENS / MÍDIAS / ARQUIVOS / LINKS */}
          {category !== "users" && category !== "conversations" && messages.length > 0 && (
            <div className="search-section">
              <div className="search-section-header">
                <span className="section-title flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-amber-400">
                    {category === "media" ? "photo_library" : category === "files" ? "description" : category === "links" ? "link" : "chat"}
                  </span>
                  <span>Mensagens</span>
                </span>
              </div>
              <div className="search-section-items">
                {messages.map((msg) => {
                  const itemIndex = currentIndexTracker++;
                  const isSelected = selectedIndex === itemIndex;
                  return (
                    <div
                      key={`msg-${msg.id}`}
                      data-search-index={itemIndex}
                      className={`search-result-item message-item ${isSelected ? "selected" : ""}`}
                      onClick={() => handleExecuteItem({ type: "message", id: `msg-${msg.id}`, data: msg })}
                    >
                      <div className="msg-result-header">
                        <div className="msg-sender-box flex items-center gap-2">
                          <strong className="msg-sender-name">{msg.sender.name}</strong>
                          <span className="msg-conv-tag">em {msg.conversationTitle}</span>
                        </div>
                        <time className="msg-time">{formatListTime(msg.createdAt)}</time>
                      </div>

                      <div className="msg-result-snippet">
                        {msg.type === "image" && (
                          <span className="media-badge flex items-center gap-1">
                            <span className="material-symbols-outlined">image</span>
                            <span>Foto</span>
                          </span>
                        )}
                        {msg.type === "file" && (
                          <span className="media-badge flex items-center gap-1">
                            <span className="material-symbols-outlined">description</span>
                            <span>{msg.fileName || "Arquivo"}</span>
                          </span>
                        )}
                        {msg.type === "audio" && (
                          <span className="media-badge flex items-center gap-1">
                            <span className="material-symbols-outlined">mic</span>
                            <span>Áudio</span>
                          </span>
                        )}
                        <p className="snippet-text">{highlightText(msg.content, query)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

