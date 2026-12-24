import { useEffect, useRef } from "react";

type RemoteAudioProps = {
  stream?: MediaStream | null;
  muted: boolean;
};

// O som fica fora dos vídeos para continuar tocando com a chamada minimizada ou em destaque.
export function RemoteAudio({ stream, muted }: RemoteAudioProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.srcObject = stream ?? null;
    }
  }, [stream]);

  return <audio ref={audioRef} autoPlay muted={muted} />;
}
