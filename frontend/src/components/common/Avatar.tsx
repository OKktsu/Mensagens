import { useState } from "react";

type AvatarProps = {
  name?: string;
  initial?: string;
  src?: string | null;
  icon?: string;
  isGroup?: boolean;
  size?: "small" | "normal" | "medium" | "large";
  isOnline?: boolean;
  className?: string;
};

// O nome sempre cai na mesma cor.
const COLORS = [
  ["#8b5cf6", "#5a2fd0"],
  ["#4a80f0", "#5f38d8"],
  ["#d9542f", "#a8327f"],
  ["#1c8f83", "#2a5fc0"],
  ["#d14f88", "#8230b8"],
  ["#b8660f", "#c03d4d"],
].map(([from, to]) => `linear-gradient(140deg, ${from}, ${to})`);

function getColorIndex(str: string): number {
  if (!str) return 0;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % COLORS.length;
}

/** Cor do rosto de quem não tem foto. */
export function faceColor(name: string) {
  return COLORS[getColorIndex(name.trim() || "user")];
}

export function Avatar({
  name,
  initial,
  src,
  icon,
  isGroup,
  size = "normal",
  isOnline,
  className = "",
}: AvatarProps) {
  const [imgError, setImgError] = useState(false);

  // Determina o nome / inicial
  const displayName = name?.trim() || "";
  const displayInitial =
    initial?.trim() ||
    (displayName ? displayName.slice(0, 1).toUpperCase() : "");

  const colorIndex = getColorIndex(displayName || initial || "user");
  const sizeClass = `avatar-${size}`;

  // Se tem imagem e não deu erro de carregamento
  if (src && !imgError) {
    return (
      <div className={`avatar-wrapper ${sizeClass} ${className}`}>
        <img
          src={src}
          alt={displayName || "Avatar"}
          className="avatar-img"
          onError={() => setImgError(true)}
          loading="lazy"
        />
        {isOnline && <span className="online-badge" title="Online" />}
      </div>
    );
  }

  // Se for grupo
  if (isGroup) {
    const groupIcon = icon || "groups";
    return (
      <div className={`avatar-wrapper ${sizeClass} ${className}`}>
        <div className="avatar-squircle is-group" title={displayName || "Grupo"}>
          <span className="material-symbols-outlined avatar-symbol">{groupIcon}</span>
        </div>
      </div>
    );
  }

  // Se for perfil de usuário sem foto
  return (
    <div className={`avatar-wrapper ${sizeClass} ${className}`}>
      <div
        className="avatar-squircle is-user"
        style={{ background: COLORS[colorIndex] }}
        title={displayName || "Usuário"}
      >
        {displayInitial ? (
          <span className="avatar-text">{displayInitial}</span>
        ) : (
          <span className="material-symbols-outlined avatar-symbol">person</span>
        )}
      </div>
      {isOnline && <span className="online-badge" title="Online" />}
    </div>
  );
}
