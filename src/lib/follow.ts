import { centsBetween, midiToHz, nearestNote } from "./notes.ts";
import { Steady } from "./steady.ts";
import { nearestString } from "./tunings.ts";

export interface FollowTarget {
  /** The open strings as note numbers; empty in chromatic mode. */
  strings: readonly number[];
  a4: number;
  /** The string to stay on, or null to follow whichever is played. */
  locked: number | null;
}

export interface Heard {
  /** The pitch, calmed down the same way as the needle. */
  hz: number;
  /** The note being tuned to. */
  midi: number;
  /** Which string that is, or null in chromatic mode. */
  string: number | null;
  /** How far off, calmed down, for the needle. Negative is flat. */
  cents: number;
  /** The same as a whole number that does not flicker, for the words. */
  whole: number;
  close: boolean;
  inTune: boolean;
}

/** A note is believed once it has been heard this many times in a row. */
const TO_BELIEVE = 3;
/**
 * A note that could be an overtone of the string still sounding takes longer,
 * as does one far from every string: both are more often two strings ringing
 * together than something being tuned.
 */
const TO_BELIEVE_OVERTONE = 6;
const TO_BELIEVE_FAR = 10;
/** Up to here from a string, in cents, a note is taken to be that string a bit off. */
const NEAR = 150;
/** Beyond this from every string it is not an instrument being tuned at all. */
const NOWHERE = 1300;
/** Readings this close together, in cents, are the same note going on. */
const SAME = 30;
/** How far the pitch of a sounding note can move between two readings, as when a peg is turned. */
const REACH = 60;
/** After this long without it, in milliseconds, a note has ended. */
const ENDED = 500;
/** How quickly the needle follows, in milliseconds: long enough to glide, short enough to feel live. */
const GLIDE = 120;
/** A move this large is someone turning a peg, and the needle goes along at once. */
const TURNED = 12;
/** The whole number only changes once the needle is this far from it. */
const STICK = 0.75;

const OVERTONES = [2, 3, 4, 1 / 2, 1 / 3, 1 / 4];

interface Note {
  key: string;
  midi: number;
  string: number | null;
}

/**
 * Turns the raw pitch readings into what the tuner shows. A real string is
 * not as tidy as a test tone: it starts sharp for an instant, wobbles by a
 * cent or two, and rings on under the next string that is plucked, which can
 * read as a note that nobody played. This takes a note on only once it has
 * lasted, ignores what does not fit, and lets the needle glide.
 */
export class Follower {
  private readonly steady = new Steady();
  private current: (Note & { hz: number; raw: number; at: number }) | null = null;
  private waiting: (Note & { raws: number[]; times: number[]; hz: number }) | null = null;
  private needle = 0;
  private whole = 0;
  private needleAt = 0;

  /** Forget everything, as when the tuning changes. */
  reset(): void {
    this.steady.reset();
    this.current = null;
    this.waiting = null;
  }

  /**
   * Takes the pitch of one stretch of sound, or null for none, at time `now`
   * in milliseconds. Gives what to show, or null when this reading adds
   * nothing and whatever was shown before still stands.
   */
  push(hz: number | null, target: FollowTarget, now: number): Heard | null {
    if (hz === null) {
      this.waiting = null;
      return null;
    }

    const { strings, a4, locked } = target;
    const string = strings.length === 0 ? null : (locked ?? nearestString(hz, strings, a4));
    const midi = string === null ? nearestNote(hz, a4).midi : strings[string]!;
    const key = `${string}:${midi}`;
    const raw = centsBetween(hz, midiToHz(midi, a4));
    const sounding = this.current !== null && now - this.current.at <= ENDED;

    // The note that is sounding, going on.
    if (sounding && this.current!.key === key && Math.abs(raw - this.current!.raw) <= REACH) {
      this.waiting = null;
      return this.take(hz, raw, a4, now);
    }

    // Anything else has to last before it is believed, and some of it never
    // is: what lies nowhere near a string, and what is far from every string
    // while being an octave or a fifth away from the note that is sounding.
    // That last one is two strings ringing together, read as one low note.
    const far = string !== null && Math.abs(raw) > NEAR;
    const overtone = sounding && isOvertone(hz, this.current!.hz);
    if (far && (overtone || (locked === null && Math.abs(raw) > NOWHERE))) {
      this.waiting = null;
      return null;
    }
    const last = this.waiting?.raws.at(-1);
    if (this.waiting?.key === key && last !== undefined && Math.abs(raw - last) <= SAME) {
      this.waiting.raws.push(raw);
      this.waiting.times.push(now);
      this.waiting.hz = hz;
    } else {
      this.waiting = { key, midi, string, raws: [raw], times: [now], hz };
    }

    const needed = far ? TO_BELIEVE_FAR : overtone ? TO_BELIEVE_OVERTONE : TO_BELIEVE;
    if (this.waiting.raws.length < needed) return null;

    // Believed: it becomes the note that is sounding, starting from all of
    // its readings so far, so that a wild first one does not set the needle.
    const { raws, times } = this.waiting;
    this.current = { key, midi, string, hz, raw, at: now };
    this.waiting = null;
    this.steady.reset();
    for (let i = 0; i < raws.length - 1; i++) this.steady.push(raws[i]!, times[i]!);
    this.needleAt = 0;
    return this.take(hz, raw, a4, now);
  }

  private take(hz: number, raw: number, a4: number, now: number): Heard {
    const note = this.current!;
    note.hz = hz;
    note.raw = raw;
    note.at = now;

    const steadied = this.steady.push(raw, now);
    const gap = steadied.cents - this.needle;
    if (this.needleAt === 0 || Math.abs(gap) > TURNED) {
      this.needle = steadied.cents;
      this.whole = Math.round(this.needle);
    } else {
      this.needle += gap * (1 - Math.exp(-(now - this.needleAt) / GLIDE));
      if (Math.abs(this.needle - this.whole) > STICK) this.whole = Math.round(this.needle);
    }
    this.needleAt = now;

    return {
      hz: midiToHz(note.midi, a4) * 2 ** (this.needle / 1200),
      midi: note.midi,
      string: note.string,
      cents: this.needle,
      // "-0 cents" would be a strange thing to read.
      whole: this.whole === 0 ? 0 : this.whole,
      close: steadied.close,
      inTune: steadied.inTune,
    };
  }
}

/** Whether `hz` is close to a whole multiple or fraction of `of`. */
function isOvertone(hz: number, of: number): boolean {
  return OVERTONES.some((times) => Math.abs(centsBetween(hz, of * times)) <= 40);
}
