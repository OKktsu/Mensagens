type CallControlsProps = {
  isMuted: boolean;
  isVideoOff: boolean;
  isDeafened: boolean;
  isScreenSharing: boolean;
  onToggleMute: () => void;
  onToggleVideo: () => void;
  onToggleDeafen?: () => void;
  onToggleScreenShare?: () => void;
  onHangUp: () => void;
};

// O navegador do celular não compartilha tela; sem suporte, o botão nem aparece.
const canShareScreen = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getDisplayMedia);

export function CallControls({
  isMuted,
  isVideoOff,
  isDeafened,
  isScreenSharing,
  onToggleMute,
  onToggleVideo,
  onToggleDeafen,
  onToggleScreenShare,
  onHangUp,
}: CallControlsProps) {
  const controls = [
    { label: "Mic", icon: isMuted ? "mic_off" : "mic", isOn: !isMuted, onClick: onToggleMute },
    { label: "Câmera", icon: isVideoOff ? "videocam_off" : "videocam", isOn: !isVideoOff, onClick: onToggleVideo },
    onToggleDeafen && {
      label: "Som",
      icon: isDeafened ? "volume_off" : "volume_up",
      isOn: !isDeafened,
      onClick: onToggleDeafen,
    },
    onToggleScreenShare &&
      canShareScreen && {
        label: "Tela",
        icon: isScreenSharing ? "stop_screen_share" : "screen_share",
        isOn: isScreenSharing,
        onClick: onToggleScreenShare,
      },
  ].filter((control) => control !== undefined && control !== false);

  return (
    <footer className="call-controls">
      {controls.map((control) => (
        <button key={control.label} type="button" aria-pressed={control.isOn} onClick={control.onClick}>
          <span className="material-symbols-outlined" aria-hidden="true">{control.icon}</span>
          {control.label}
        </button>
      ))}
      <button type="button" className="is-hangup" onClick={onHangUp}>
        <span className="material-symbols-outlined" aria-hidden="true">call_end</span>
        Desligar
      </button>
    </footer>
  );
}
