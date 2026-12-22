"use client";

import { useSyncExternalStore } from "react";
import { asset } from "@/lib/env";

/** Recorded sounds, in `public/sounds`. */
const FILES = {
  show: { file: "show.mp3", volume: 0.5 },
  boump: { file: "boump.mp3", volume: 0.35 },
  answer: { file: "answersSound.mp3", volume: 0.35 },
  results: { file: "results.mp3", volume: 0.3 },
  third: { file: "three.mp3", volume: 0.35 },
  second: { file: "second.mp3", volume: 0.35 },
  first: { file: "first.mp3", volume: 0.4 },
  drumroll: { file: "snearRoll.mp3", volume: 0.35 },
  music: { file: "answersMusic.mp3", volume: 0.22 },
} as const;

type Wave = OscillatorType;
/** Frequency in Hz, start and length in seconds. */
type Note = [frequency: number, start: number, length: number, wave?: Wave];

/** Short effects played by the browser, with no file to download. */
const TONES: Record<string, { volume: number; notes: Note[] }> = {
  click: { volume: 0.12, notes: [[520, 0, 0.05, "triangle"]] },
  join: { volume: 0.2, notes: [[523, 0, 0.09], [784, 0.08, 0.14]] },
  tick: { volume: 0.16, notes: [[1100, 0, 0.04, "square"]] },
  correct: { volume: 0.24, notes: [[659, 0, 0.12], [784, 0.1, 0.12], [1047, 0.2, 0.28]] },
  wrong: { volume: 0.18, notes: [[220, 0, 0.18, "sawtooth"], [165, 0.16, 0.32, "sawtooth"]] },
  coin: { volume: 0.22, notes: [[988, 0, 0.08, "square"], [1319, 0.08, 0.35, "square"]] },
  sent: { volume: 0.18, notes: [[784, 0, 0.1], [523, 0.09, 0.2]] },
};

/** Lobby loop: one bar per chord, eight steps per bar. */
const LOBBY = {
  volume: 0.07,
  step: 0.2,
  chords: [
    [261.6, 329.6, 392, 523.3],
    [220, 261.6, 329.6, 440],
    [174.6, 220, 261.6, 349.2],
    [196, 246.9, 293.7, 392],
  ],
  pattern: [0, 2, 1, 3, 2, 1, 3, 2],
};

export type Sound = keyof typeof FILES | keyof typeof TONES;
export type Track = "lobby" | "question" | "drumroll";

const MUTE_KEY = "sq-muted";

class AudioPlayer {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly buffers = new Map<string, Promise<AudioBuffer>>();
  private readonly listeners = new Set<() => void>();
  private muted: boolean | null = null;
  private track: { name: Track; stop: () => void } | null = null;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly isMuted = () => {
    if (this.muted === null) {
      try {
        this.muted = localStorage.getItem(MUTE_KEY) === "1";
      } catch {
        this.muted = false;
      }
    }
    return this.muted;
  };

  setMuted(muted: boolean) {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch {
      /* The choice only lasts for this page. */
    }
    if (this.master) this.master.gain.value = muted ? 0 : 1;
    this.listeners.forEach((listener) => listener());
  }

  play(sound: Sound) {
    const output = this.open();
    if (!output || this.isMuted()) return;
    if (sound in TONES) {
      const { volume, notes } = TONES[sound as keyof typeof TONES];
      notes.forEach((note) => this.tone(output, note, volume));
    } else {
      const { file, volume } = FILES[sound as keyof typeof FILES];
      void this.start(file, volume, false).catch(() => {});
    }
  }

  /** Starts a looping track and stops the previous one. */
  playTrack(name: Track) {
    if (this.track?.name === name) return;
    this.stopTrack();
    if (!this.open()) return;
    if (name === "lobby") {
      this.track = { name, stop: this.loopLobby() };
      return;
    }
    let source: AudioBufferSourceNode | null = null;
    let stopped = false;
    this.track = {
      name,
      stop: () => {
        stopped = true;
        source?.stop();
      },
    };
    const { file, volume } = FILES[name === "question" ? "music" : "drumroll"];
    this.start(file, volume, name === "question")
      .then((node) => {
        source = node;
        if (stopped) node.stop();
      })
      .catch(() => {});
  }

  stopTrack(name?: Track) {
    if (name && this.track?.name !== name) return;
    this.track?.stop();
    this.track = null;
  }

  /** Browsers keep audio suspended until the visitor touches the page. */
  private open(): GainNode | null {
    if (typeof window === "undefined" || typeof AudioContext === "undefined") return null;
    if (!this.context) {
      const context = new AudioContext();
      this.context = context;
      this.master = context.createGain();
      this.master.gain.value = this.isMuted() ? 0 : 1;
      this.master.connect(context.destination);
      const resume = () => void context.resume().catch(() => {});
      window.addEventListener("pointerdown", resume);
      window.addEventListener("keydown", resume);
    }
    if (this.context.state === "suspended") void this.context.resume().catch(() => {});
    return this.master;
  }

  private load(file: string): Promise<AudioBuffer> {
    let buffer = this.buffers.get(file);
    if (!buffer) {
      buffer = fetch(asset(`/sounds/${file}`))
        .then((response) => {
          if (!response.ok) throw new Error(`Missing sound ${file}`);
          return response.arrayBuffer();
        })
        .then((data) => this.context!.decodeAudioData(data));
      buffer.catch(() => this.buffers.delete(file));
      this.buffers.set(file, buffer);
    }
    return buffer;
  }

  private async start(file: string, volume: number, loop: boolean): Promise<AudioBufferSourceNode> {
    const buffer = await this.load(file);
    const context = this.context!;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.loop = loop;
    gain.gain.value = volume;
    source.connect(gain).connect(this.master!);
    source.start();
    return source;
  }

  private tone(output: AudioNode, [frequency, offset, length, wave = "sine"]: Note, volume: number, at = 0) {
    const context = this.context!;
    const start = Math.max(at, context.currentTime) + offset;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(output);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  private loopLobby(): () => void {
    const context = this.context!;
    const bus = context.createGain();
    bus.connect(this.master!);
    let step = 0;
    let next = context.currentTime + 0.05;
    const schedule = () => {
      // Skip the time spent suspended or in a background tab.
      if (next < context.currentTime) next = context.currentTime + 0.05;
      while (next < context.currentTime + 1.2) {
        const chord = LOBBY.chords[Math.floor(step / LOBBY.pattern.length) % LOBBY.chords.length];
        const position = step % LOBBY.pattern.length;
        this.tone(bus, [chord[LOBBY.pattern[position]], 0, 0.3, "triangle"], LOBBY.volume, next);
        if (position % 4 === 0) this.tone(bus, [chord[0] / 2, 0, 0.6, "sine"], LOBBY.volume * 1.4, next);
        next += LOBBY.step;
        step += 1;
      }
    };
    schedule();
    const interval = setInterval(schedule, 400);
    return () => {
      clearInterval(interval);
      bus.gain.setTargetAtTime(0, context.currentTime, 0.08);
      setTimeout(() => bus.disconnect(), 600);
    };
  }
}

export const audio = new AudioPlayer();

export function useMuted(): [boolean, (muted: boolean) => void] {
  const muted = useSyncExternalStore(audio.subscribe, audio.isMuted, () => false);
  return [muted, (value) => audio.setMuted(value)];
}
