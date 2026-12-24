import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { ConversationRequest, searchUsers, User } from "../../services/api";
import { ActionMenu } from "../common/ActionMenu";
import { Avatar } from "../common/Avatar";

type FoundPerson = Awaited<ReturnType<typeof searchUsers>>["users"][number];

type FriendsPanelProps = {
  token: string;
  friends: User[];
  receivedRequests: ConversationRequest[];
  sentRequests: ConversationRequest[];
  onlineUserIds?: Set<string>;
  onSendRequest: (userId: string) => Promise<void>;
  onAccept: (requestId: string) => Promise<void>;
  onReject: (requestId: string) => Promise<void>;
  onCancel: (requestId: string) => Promise<void>;
  onOpenChat: (userId: string) => void | Promise<void>;
  onOpenProfile: (user: User) => void;
  onRemoveFriend: (user: User) => Promise<void>;
};

const MIN_QUERY = 2;

export function FriendsPanel({
  token,
  friends,
  receivedRequests,
  sentRequests,
  onlineUserIds,
  onSendRequest,
  onAccept,
  onReject,
  onCancel,
  onOpenChat,
  onOpenProfile,
  onRemoveFriend,
}: FriendsPanelProps) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<FoundPerson[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ friend: User; anchor: HTMLElement; confirming: boolean } | null>(null);
  const lastSearchRef = useRef(0);

  const term = query.trim();
  const isSearching = term.length >= MIN_QUERY;

  const search = useCallback(async () => {
    const searchId = ++lastSearchRef.current;
    if (term.length < MIN_QUERY) {
      setFound(null);
      return;
    }
    try {
      const response = await searchUsers(token, term);
      if (searchId !== lastSearchRef.current) return;
      setFound(response.users);
      setError("");
    } catch (caughtError) {
      if (searchId !== lastSearchRef.current) return;
      setFound([]);
      setError(caughtError instanceof Error ? caughtError.message : "Não foi possível buscar agora.");
    }
  }, [term, token]);

  // Os pedidos entram aqui para o botão de cada resultado acompanhar o que mudou.
  useEffect(() => {
    const timer = setTimeout(search, 300);
    return () => clearTimeout(timer);
  }, [search, friends, receivedRequests, sentRequests]);

  async function run(id: string, action: () => void | Promise<void>) {
    setBusyId(id);
    setError("");
    try {
      await action();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Não deu certo. Tente de novo.");
    } finally {
      setBusyId(null);
    }
  }

  function person(user: User, detail: string) {
    return (
      <button type="button" className="friend-person" onClick={() => onOpenProfile(user)} title="Ver perfil">
        <Avatar name={user.name} src={user.avatarUrl} isOnline={onlineUserIds?.has(user.id)} size="medium" />
        <span>
          <strong>{user.name}</strong>
          <small>{detail}</small>
        </span>
      </button>
    );
  }

  function actionFor(user: FoundPerson) {
    const isBusy = busyId === user.id;

    if (user.relationship === "FRIEND") {
      return (
        <button type="button" className="btn" disabled={isBusy} onClick={() => run(user.id, () => onOpenChat(user.id))}>
          Conversar
        </button>
      );
    }
    if (user.relationship === "OUTGOING_REQUEST") {
      return <span className="friend-state">Pedido enviado</span>;
    }
    if (user.relationship === "INCOMING_REQUEST") {
      const received = receivedRequests.find((item) => item.sender.id === user.id);
      return (
        <button
          type="button"
          className="btn btn-main"
          disabled={isBusy || !received}
          onClick={() => received && run(user.id, () => onAccept(received.id))}
        >
          Aceitar
        </button>
      );
    }
    return (
      <button
        type="button"
        className="btn btn-main"
        disabled={isBusy}
        onClick={() => run(user.id, () => onSendRequest(user.id))}
      >
        {isBusy ? "Enviando..." : "Adicionar"}
      </button>
    );
  }

  return (
    <div className="friends-panel">
      <form
        className="friend-add"
        role="search"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          search();
        }}
      >
        <label htmlFor="friend-search">Adicionar amigo</label>
        <div className="friend-add-field">
          <span className="material-symbols-outlined" aria-hidden="true">person_search</span>
          <input
            id="friend-search"
            type="search"
            autoComplete="off"
            placeholder="Nome ou e-mail da pessoa"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        {!isSearching && <p>Ache a pessoa e envie o pedido. Quando ela aceitar, a conversa abre para os dois.</p>}
      </form>

      {error && <p className="friend-error" role="alert">{error}</p>}

      {isSearching ? (
        <section aria-live="polite">
          <h2>Resultado da busca</h2>
          {found === null && <p className="friend-empty">Buscando...</p>}
          {found?.length === 0 && !error && (
            <p className="friend-empty">
              Ninguém com "{term}" por aqui. Confira a escrita ou peça para a pessoa criar uma conta.
            </p>
          )}
          <ul>
            {found?.map((user) => (
              <li key={user.id}>
                {person(user, user.email)}
                {actionFor(user)}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          {receivedRequests.length > 0 && (
            <section>
              <h2>Querem ser seus amigos <b>{receivedRequests.length}</b></h2>
              <ul>
                {receivedRequests.map((item) => (
                  <li key={item.id} className="is-request">
                    {person(item.sender, item.sender.email)}
                    <div className="friend-buttons">
                      <button
                        type="button"
                        className="btn btn-main"
                        disabled={busyId === item.id}
                        onClick={() => run(item.id, () => onAccept(item.id))}
                      >
                        Aceitar
                      </button>
                      <button
                        type="button"
                        className="btn"
                        disabled={busyId === item.id}
                        onClick={() => run(item.id, () => onReject(item.id))}
                      >
                        Recusar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {sentRequests.length > 0 && (
            <section>
              <h2>Pedidos que você enviou</h2>
              <ul>
                {sentRequests.map((item) => (
                  <li key={item.id}>
                    {person(item.receiver, "Esperando resposta")}
                    <button
                      type="button"
                      className="btn"
                      disabled={busyId === item.id}
                      onClick={() => run(item.id, () => onCancel(item.id))}
                    >
                      Cancelar
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2>Seus amigos {friends.length > 0 && <b>{friends.length}</b>}</h2>
            {friends.length === 0 && (
              <p className="friend-empty">Você ainda não tem amigos aqui. Busque alguém no campo acima.</p>
            )}
            <ul>
              {friends.map((friend) => (
                <li key={friend.id}>
                  {person(
                    friend,
                    [friend.statusEmoji, friend.customStatus].filter(Boolean).join(" ") ||
                      (onlineUserIds?.has(friend.id) ? "Online" : "Offline"),
                  )}
                  <button
                    type="button"
                    className="btn"
                    disabled={busyId === friend.id}
                    onClick={() => run(friend.id, () => onOpenChat(friend.id))}
                  >
                    Conversar
                  </button>
                  <button
                    type="button"
                    className="btn-icon"
                    aria-label={`Mais opções de ${friend.name}`}
                    title="Mais opções"
                    onClick={(event) => setMenu({ friend, anchor: event.currentTarget, confirming: false })}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">more_vert</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {menu && (
        <ActionMenu
          key={menu.confirming ? "confirm" : "menu"}
          label={menu.friend.name}
          title={
            menu.confirming
              ? `Remover ${menu.friend.name} dos amigos? As mensagens continuam guardadas.`
              : menu.friend.name
          }
          anchor={menu.anchor}
          onClose={() => setMenu(null)}
          items={
            menu.confirming
              ? [
                  {
                    id: "confirm",
                    icon: "person_remove",
                    label: "Remover amigo",
                    danger: true,
                    onSelect: () => run(menu.friend.id, () => onRemoveFriend(menu.friend)),
                  },
                  { id: "cancel", icon: "close", label: "Cancelar", onSelect: () => {} },
                ]
              : [
                  { id: "profile", icon: "person", label: "Ver perfil", onSelect: () => onOpenProfile(menu.friend) },
                  {
                    id: "remove",
                    icon: "person_remove",
                    label: "Remover dos amigos",
                    danger: true,
                    keepOpen: true,
                    onSelect: () => setMenu({ ...menu, confirming: true }),
                  },
                ]
          }
        />
      )}
    </div>
  );
}
