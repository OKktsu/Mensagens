import { useEffect, useState, FormEvent } from "react";
import { ATMOSPHERES, setAtmosphere, useAtmosphere } from "../../utils/atmosphere";
import { Brand } from "../common/Brand";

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
  const atmosphere = useAtmosphere();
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
      <section className="login-scene">
        <h1><Brand /></h1>
        <div className="login-lines">
          <p>Partiu praia amanhã?</p>
          <p className="is-reply">Só se você levar o guarda-sol!</p>
        </div>
        <div className="login-moods">
          <span id="login-moods-label">Escolha a atmosfera</span>
          <div role="group" aria-labelledby="login-moods-label">
            {ATMOSPHERES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-label={item.name}
                aria-pressed={item.id === atmosphere}
                title={item.name}
                onClick={() => setAtmosphere(item.id)}
              >
                <i data-atmosphere={item.id} />
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="login-form-panel">
        <h2>{isLogin ? "Entre na conversa" : "Crie sua conta"}</h2>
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
