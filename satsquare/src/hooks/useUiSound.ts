"use client";

import { useCallback, useRef } from "react";
import useSound from "use-sound";
import { SFX_BOUMP_SOUND, SFX_SHOW_SOUND } from "@/lib/sounds";

export function useUiSound() {
  const [playClick] = useSound(SFX_BOUMP_SOUND, { volume: 0.28 });
  const [playSoft] = useSound(SFX_SHOW_SOUND, { volume: 0.22 });
  const last = useRef(0);

  const click = useCallback(() => {
    const now = Date.now();
    if (now - last.current < 80) return;
    last.current = now;
    try {
      playClick();
    } catch {
      /* audio unlock */
    }
  }, [playClick]);

  const soft = useCallback(() => {
    try {
      playSoft();
    } catch {
      /* audio unlock */
    }
  }, [playSoft]);

  return { click, soft };
}
