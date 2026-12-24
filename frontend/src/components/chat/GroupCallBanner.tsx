type GroupCallBannerProps = {
  callType: "audio" | "video";
  participantCount: number;
  initiatorName: string;
  onJoin: () => void;
};

export function GroupCallBanner({
  callType,
  participantCount,
  initiatorName,
  onJoin,
}: GroupCallBannerProps) {
  const isVideo = callType === "video";

  return (
    <div className="group-call-banner" role="status">
      <span className="material-symbols-outlined" aria-hidden="true">
        {isVideo ? "videocam" : "call"}
      </span>
      <div>
        <strong>Chamada de {isVideo ? "vídeo" : "voz"} em andamento</strong>
        <span>
          {initiatorName} começou, {participantCount} {participantCount > 1 ? "pessoas" : "pessoa"} na chamada
        </span>
      </div>
      <button type="button" className="btn" onClick={onJoin} aria-label="Entrar na chamada em grupo">
        Entrar
      </button>
    </div>
  );
}
