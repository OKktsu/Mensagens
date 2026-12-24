import { useRef, useState } from "react";
import type { AuthUser } from "../../services/api";
import { ActionMenu } from "../common/ActionMenu";
import { Avatar } from "../common/Avatar";

type ProfileDockProps = {
  currentUser: AuthUser;
  onLogout: () => void;
  onOpenProfile: () => void;
  onOpenStarred: () => void;
  isMicMuted: boolean;
  isAudioMuted: boolean;
  isVideoOff: boolean;
  isInCall: boolean;
  onToggleMic: () => void;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
};

export function ProfileDock({
  currentUser,
  onLogout,
  onOpenProfile,
  onOpenStarred,
  isMicMuted,
  isAudioMuted,
  isVideoOff,
  isInCall,
  onToggleMic,
  onToggleAudio,
  onToggleVideo,
}: ProfileDockProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const status = [currentUser.statusEmoji, currentUser.customStatus].filter(Boolean).join(" ");

  // Microfone, som e câmera só fazem efeito durante uma chamada, então só aparecem nela.
  const callControls = [
    {
      id: "mic",
      label: isMicMuted ? "Ligar microfone" : "Desligar microfone",
      icon: isMicMuted ? "mic_off" : "mic",
      isOff: isMicMuted,
      onClick: onToggleMic,
    },
    {
      id: "audio",
      label: isAudioMuted ? "Ligar som" : "Desligar som",
      icon: isAudioMuted ? "headset_off" : "headphones",
      isOff: isAudioMuted,
      onClick: onToggleAudio,
    },
    {
      id: "video",
      label: isVideoOff ? "Ligar câmera" : "Desligar câmera",
      icon: isVideoOff ? "videocam_off" : "videocam",
      isOff: isVideoOff,
      onClick: onToggleVideo,
    },
  ];

  return (
    <div className="sidebar-profile-dock">
      <div className="profile-dock-card">
        <button type="button" className="profile-user-group" onClick={onOpenProfile} title="Editar meu perfil">
          <Avatar name={currentUser.name} src={currentUser.avatarUrl} size="normal" isOnline />
          <span className="profile-text-details">
            <span className="profile-user-name">{currentUser.name}</span>
            <span className="profile-user-handle">{status || "Online"}</span>
          </span>
        </button>

        <div className="profile-actions-group">
          {isInCall &&
            callControls.map((control) => (
              <button
                key={control.id}
                type="button"
                className={`profile-action-btn ${control.isOff ? "is-off" : "is-active"}`}
                onClick={control.onClick}
                title={control.label}
                aria-label={control.label}
              >
                <span className="material-symbols-outlined" aria-hidden="true">{control.icon}</span>
              </button>
            ))}

          <button
            ref={menuButtonRef}
            type="button"
            className="profile-action-btn"
            onClick={() => setIsMenuOpen(true)}
            title="Minha conta"
            aria-label="Minha conta"
            aria-haspopup="dialog"
          >
            <span className="material-symbols-outlined" aria-hidden="true">settings</span>
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <ActionMenu
          label="Minha conta"
          title={currentUser.email}
          anchor={menuButtonRef.current}
          onClose={() => setIsMenuOpen(false)}
          items={[
            { id: "profile", icon: "person", label: "Editar perfil", onSelect: onOpenProfile },
            { id: "starred", icon: "star", label: "Mensagens favoritas", onSelect: onOpenStarred },
            { id: "logout", icon: "logout", label: "Sair da conta", danger: true, onSelect: onLogout },
          ]}
        />
      )}
    </div>
  );
}
