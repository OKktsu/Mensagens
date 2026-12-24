import { useEffect, useState, FormEvent } from "react";

type AuthMode = "login" | "register";

type AuthScreenProps = {
  isLoading: boolean;
  error: string;
  onLogin: (email: string, password: string) => Promise<unknown>;
  onRegister: (name: string, email: string, password: string) => Promise<unknown>;
  onClearError: () => void;
};

export function AuthScreen({
  isLoading,
  error,
  onLogin,
  onRegister,
  onClearError,
}: AuthScreenProps) {
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isTakingLong, setIsTakingLong] = useState(false);

  // O servidor gratuito dorme sem uso e leva até um minuto para voltar; melhor avisar do que parecer travado.
  useEffect(() => {
    if (!isLoading) {
      setIsTakingLong(false);
      return;
    }
    const timer = setTimeout(() => setIsTakingLong(true), 4000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onClearError();

    if (authMode === "login") {
      await onLogin(email, password).catch(() => {});
    } else {
      await onRegister(name, email, password).catch(() => {});
    }
  }

  function toggleMode() {
    onClearError();
    setAuthMode(authMode === "login" ? "register" : "login");
  }

  const isLogin = authMode === "login";

  return (
    <main className="login">
      <section className="login-strip" aria-label="Uma conversa no PulseChat">
        <h1 className="login-logo">PulseChat</h1>

        <div className="login-panel">
          <p className="login-caption">Sexta, 18h02...</p>
          <p className="login-line from-left">Partiu praia amanhã?</p>
          <p className="login-line from-right">Só se você levar o guarda-sol!</p>
          <div className="login-cast" aria-hidden="true">
            <svg viewBox="0 0 120 130">
              <path d="M8 130c0-30 20-44 48-44s50 14 50 44" fill="#ffd23f" />
              <path d="M46 72h22v20q-11 9-22 0z" fill="#e8a47c" />
              <circle cx="57" cy="50" r="30" fill="#e8a47c" />
              <path d="M27 52C20 18 42 8 60 10c22 0 32 18 27 38-10-2-18-8-22-16-8 10-22 14-38 20z" fill="#3b1d6e" />
              <path d="M52 50v7M74 50v7" />
              <path d="M54 66q10 9 19-1" fill="none" />
            </svg>
            <svg viewBox="0 0 120 130">
              <path d="M14 130c0-30 20-44 50-44s48 14 48 44" fill="#5ad1c8" />
              <path d="M52 72h22v20q-11 9-22 0z" fill="#9b5f3f" />
              <circle cx="35" cy="40" r="17" fill="#ff8fa3" />
              <circle cx="90" cy="40" r="17" fill="#ff8fa3" />
              <circle cx="62" cy="24" r="19" fill="#ff8fa3" />
              <circle cx="63" cy="52" r="29" fill="#9b5f3f" />
              <path d="M46 50v7M68 50v7" />
              <path d="M46 64q11 13 22 0z" fill="#fffdf5" />
            </svg>
          </div>
        </div>
      </section>

      <section className="login-form-panel">
        <h2>{isLogin ? "E aí, de volta na área?" : "Entre para a história"}</h2>
        <p className="login-sub">
          {isLogin
            ? "Mensagens, grupos e chamadas com seus amigos."
            : "Leva menos de um minuto: nome, e-mail e senha."}
        </p>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <label>
              Nome
              <input
                autoComplete="name"
                placeholder="Seu nome ou apelido"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
          )}

          <label>
            E-mail
            <input
              type="email"
              autoComplete="email"
              placeholder="voce@exemplo.com"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <div className="login-password">
            <label htmlFor="password">Senha</label>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isLogin ? "current-password" : "new-password"}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button
              type="button"
              aria-label={showPassword ? "Esconder senha" : "Mostrar senha"}
              onClick={() => setShowPassword(!showPassword)}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {showPassword ? "visibility_off" : "visibility"}
              </span>
            </button>
          </div>

          {error && <p className="friend-error" role="alert">{error}</p>}

          <button className="btn btn-main login-submit" disabled={isLoading} type="submit">
            {isLoading ? (isLogin ? "Entrando..." : "Criando conta...") : isLogin ? "Entrar" : "Criar conta"}
          </button>

          {isTakingLong && (
            <p className="login-waking" role="status">
              O servidor pode estar ligando agora. No primeiro acesso isso leva até um minuto.
            </p>
          )}
        </form>

        <p className="login-switch">
          {isLogin ? "Ainda não tem conta?" : "Já tem uma conta?"}
          <button type="button" onClick={toggleMode}>{isLogin ? "Criar conta" : "Entrar"}</button>
        </p>
      </section>
    </main>
  );
}
