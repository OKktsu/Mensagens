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

  return (
    <div className="pulse-auth-root">
      {/* 1. ATMOSFERA E CENÁRIO 3D */}
      <div className="pulse-auth-bg" aria-hidden="true">
        <img
          alt="PulseChat Dynamic Sonic Waves"
          className="pulse-auth-bg-img"
          src="/bg-mesh.png"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://lh3.googleusercontent.com/aida/AEtjO1VytIphcKLjPD0xJkj7ZWP4XxBVRjT_p987UXdIpSNaQ4snK-9oh0mkDUjwvpzzGwjXEsJ5t8xx-sK1IZ4nClRZiLPQ1A2dxsnCxPHsvg29zs9vBPeJfHeB0nSvtmNHN2YeyYpc6nHv7ZiFkx-L_sOJoV3EzNw7twwWMVwWoRQ7DazrwbcBxBXWJ4MszITuWeq4pMW30_7I6ZhK1BJ4K0UBcg-x0xPioS10GbVSPsXrOpbX5XVXsH7bNeg";
          }}
        />
        <div className="pulse-auth-bg-mesh" />
        <div className="pulse-auth-bg-vignette" />
      </div>

      {/* 2. CABEÇALHO DA MARCA */}
      <header className="pulse-auth-header">
        <div className="pulse-auth-logo">
          <div className="pulse-auth-logo-badge">
            <div className="pulse-auth-logo-inner">
              <svg
                width="20"
                height="20"
                style={{ width: "20px", height: "20px", color: "#a78bfa" }}
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                <path d="M12 3v18" />
                <path d="M17 7v10" />
                <path d="M7 9v6" />
                <path d="M21 11v2" />
                <path d="M3 11v2" />
              </svg>
            </div>
          </div>
          <div className="pulse-auth-logo-title">
            Pulse<span>Chat</span>
          </div>
        </div>

        <div className="pulse-auth-status-pill">
          <span className="pulse-auth-status-dot" />
          <span>Chat, grupos e chamadas</span>
        </div>
      </header>

      {/* 3. CARD CENTRAL DUAL SPLIT */}
      <main className="pulse-auth-main">
        <div className="pulse-auth-card">
          <div className="pulse-auth-card-topline" />

          <div className="pulse-auth-card-grid">
            {/* COLUNA ESQUERDA: FORMULÁRIO */}
            <section>
              <h1 className="pulse-auth-title">
                {authMode === "login" ? "E aí, de volta na área?" : "Crie sua conta"}
              </h1>
              <p className="pulse-auth-desc">
                {authMode === "login"
                  ? "Suas conversas estão te esperando."
                  : "Leva menos de um minuto: nome, e-mail e senha."}
              </p>

              <form className="pulse-auth-form" onSubmit={handleSubmit}>
                {authMode === "register" && (
                  <div className="pulse-auth-field">
                    <label className="pulse-auth-label" htmlFor="name">
                      <span>Nome</span>
                    </label>
                    <div className="pulse-auth-input-wrap">
                      <input
                        className="pulse-auth-input"
                        id="name"
                        autoComplete="name"
                        placeholder="Seu nome ou apelido"
                        required
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="pulse-auth-field">
                  <label className="pulse-auth-label" htmlFor="email">
                    <span>E-mail</span>
                  </label>
                  <div className="pulse-auth-input-wrap">
                    <input
                      className="pulse-auth-input"
                      id="email"
                      autoComplete="email"
                      placeholder="email@exemplo.com"
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="pulse-auth-field">
                  <label className="pulse-auth-label" htmlFor="password">
                    <span>Senha</span>
                  </label>
                  <div className="pulse-auth-input-wrap">
                    <input
                      className="pulse-auth-input has-eye"
                      id="password"
                      autoComplete={authMode === "login" ? "current-password" : "new-password"}
                      placeholder="••••••••••••"
                      required
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      aria-label={showPassword ? "Esconder senha" : "Mostrar senha"}
                      className="pulse-auth-eye-btn"
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                        {showPassword ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="pulse-auth-error-banner" role="alert">
                    <span className="material-symbols-outlined" style={{ fontSize: "16px", color: "#f87171" }}>
                      error
                    </span>
                    <span>{error}</span>
                  </div>
                )}

                <button className="pulse-auth-submit-btn" disabled={isLoading} type="submit">
                  {isLoading ? (
                    <span>{authMode === "login" ? "Entrando..." : "Criando conta..."}</span>
                  ) : (
                    <>
                      <span>{authMode === "login" ? "Entrar no PulseChat" : "Criar conta"}</span>
                      <svg
                        width="16"
                        height="16"
                        style={{ width: "16px", height: "16px", color: "#e0e7ff" }}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d="M14 5l7 7m0 0l-7 7m7-7H3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2.2"
                        />
                      </svg>
                    </>
                  )}
                </button>

                {isTakingLong && (
                  <p className="pulse-auth-waking" role="status">
                    O servidor pode estar ligando agora. No primeiro acesso isso leva até um minuto.
                  </p>
                )}
              </form>

              <div className="pulse-auth-switch-text">
                {authMode === "login" ? (
                  <>
                    Ainda não tem conta?
                    <button className="pulse-auth-switch-link" type="button" onClick={toggleMode}>
                      Crie uma agora
                    </button>
                  </>
                ) : (
                  <>
                    Já tem uma conta?
                    <button className="pulse-auth-switch-link" type="button" onClick={toggleMode}>
                      Fazer login
                    </button>
                  </>
                )}
              </div>
            </section>

            {/* DIVISOR VERTICAL */}
            <div className="pulse-auth-divider" />

            {/* COLUNA DIREITA: O QUE DÁ PARA FAZER */}
            <section className="pulse-auth-qr-section">
              <h2 className="pulse-auth-qr-title">Tudo num lugar só</h2>
              <ul className="pulse-auth-features">
                <li>
                  <span className="material-symbols-outlined">bolt</span>
                  Mensagens em tempo real
                </li>
                <li>
                  <span className="material-symbols-outlined">groups</span>
                  Grupos com seus amigos
                </li>
                <li>
                  <span className="material-symbols-outlined">videocam</span>
                  Chamadas de voz e vídeo
                </li>
              </ul>
            </section>
          </div>
        </div>
      </main>

    </div>
  );
}
