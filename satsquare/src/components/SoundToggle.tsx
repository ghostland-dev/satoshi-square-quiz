"use client";

import { FaVolumeMute, FaVolumeUp } from "react-icons/fa";
import { useMuted } from "@/lib/audio";

export default function SoundToggle() {
  const [muted, setMuted] = useMuted();
  const label = muted ? "Turn sound on" : "Turn sound off";
  return (
    <button type="button" className="ss-icon-btn" aria-label={label} title={label} onClick={() => setMuted(!muted)}>
      {muted ? <FaVolumeMute aria-hidden /> : <FaVolumeUp aria-hidden />}
    </button>
  );
}
