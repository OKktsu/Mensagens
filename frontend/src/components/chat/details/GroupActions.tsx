import { FormEvent, useState } from "react";

type GroupActionsProps = {
  title: string;
  onRename: (title: string) => Promise<void>;
  onAddPeople: () => void;
  onLeave: () => Promise<void>;
};

export function GroupActions({ title, onRename, onAddPeople, onLeave }: GroupActionsProps) {
  const [mode, setMode] = useState<"menu" | "rename" | "leave">("menu");
  const [name, setName] = useState(title);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    setError("");
    try {
      await action();
      setMode("menu");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Não deu certo. Tente de novo.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="group-actions">
      {mode === "menu" && (
        <>
          <button type="button" className="btn" onClick={onAddPeople}>
            <span className="material-symbols-outlined" aria-hidden="true">person_add</span>
            Adicionar pessoas
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setName(title);
              setMode("rename");
            }}
          >
            <span className="material-symbols-outlined" aria-hidden="true">edit</span>
            Mudar nome
          </button>
          <button type="button" className="btn btn-danger" onClick={() => setMode("leave")}>
            <span className="material-symbols-outlined" aria-hidden="true">logout</span>
            Sair do grupo
          </button>
        </>
      )}

      {mode === "rename" && (
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            run(() => onRename(name));
          }}
        >
          <label htmlFor="group-rename">Nome do grupo</label>
          <input
            id="group-rename"
            value={name}
            maxLength={60}
            autoFocus
            onChange={(event) => setName(event.target.value)}
          />
          <div className="friend-buttons">
            <button type="submit" className="btn btn-main" disabled={isBusy || !name.trim()}>Salvar</button>
            <button type="button" className="btn" onClick={() => setMode("menu")}>Cancelar</button>
          </div>
        </form>
      )}

      {mode === "leave" && (
        <div>
          <p>Sair de {title}? Você deixa de receber as mensagens do grupo.</p>
          <div className="friend-buttons">
            <button type="button" className="btn btn-danger" disabled={isBusy} onClick={() => run(onLeave)}>
              Sair do grupo
            </button>
            <button type="button" className="btn" onClick={() => setMode("menu")}>Cancelar</button>
          </div>
        </div>
      )}

      {error && <p className="friend-error" role="alert">{error}</p>}
    </div>
  );
}
