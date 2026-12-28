import { clampBpm, meterById } from "./metronome.ts";
import { DEFAULT_A4 } from "./notes.ts";
import { INSTRUMENTS, type InstrumentId } from "./tunings.ts";

export const MIN_A4 = 430;
export const MAX_A4 = 450;

export interface Settings {
  instrument: InstrumentId;
  /** The tuning last used on each instrument. */
  tunings: Partial<Record<InstrumentId, string>>;
  /** The pitch of the A above middle C, in hertz. */
  a4: number;
  /** A short buzz when a string comes into tune, where the phone can. */
  vibrate: boolean;
  bpm: number;
  meter: string;
  chordInstrument: "guitar" | "ukulele";
}

export const DEFAULT_SETTINGS: Settings = {
  instrument: "guitar",
  tunings: {},
  a4: DEFAULT_A4,
  vibrate: true,
  bpm: 100,
  meter: "4/4",
  chordInstrument: "guitar",
};

const KEY = "tuner-settings";

/**
 * Settings out of whatever was stored: anything missing, of the wrong kind or
 * out of range becomes its default, so an old or damaged copy cannot break
 * the app.
 */
export function parseSettings(stored: string | null): Settings {
  let raw: Record<string, unknown> = {};
  try {
    const parsed: unknown = stored === null ? null : JSON.parse(stored);
    if (typeof parsed === "object" && parsed !== null) raw = parsed as Record<string, unknown>;
  } catch {
    // Not JSON: start from the defaults.
  }

  const instrument = INSTRUMENTS.find((candidate) => candidate.id === raw.instrument);
  const tunings: Settings["tunings"] = {};
  if (typeof raw.tunings === "object" && raw.tunings !== null) {
    for (const { id, tunings: known } of INSTRUMENTS) {
      const chosen = (raw.tunings as Record<string, unknown>)[id];
      if (known.some((tuning) => tuning.id === chosen)) tunings[id] = chosen as string;
    }
  }
  const a4 = typeof raw.a4 === "number" && Number.isFinite(raw.a4) ? raw.a4 : DEFAULT_A4;

  return {
    instrument: instrument?.id ?? DEFAULT_SETTINGS.instrument,
    tunings,
    a4: Math.min(MAX_A4, Math.max(MIN_A4, Math.round(a4))),
    vibrate: typeof raw.vibrate === "boolean" ? raw.vibrate : DEFAULT_SETTINGS.vibrate,
    bpm: typeof raw.bpm === "number" ? clampBpm(raw.bpm) : DEFAULT_SETTINGS.bpm,
    meter: meterById(typeof raw.meter === "string" ? raw.meter : "").id,
    chordInstrument: raw.chordInstrument === "ukulele" ? "ukulele" : "guitar",
  };
}

export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY));
  } catch {
    // Storage can be switched off; the app then forgets between visits.
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Nothing to be done; the settings still hold until the app is closed.
  }
}
