/** How many cents either side of a note still count as in tune. */
export const IN_TUNE_CENTS = 5;

export interface SteadyOptions {
  /** How many cents either side still counts as in tune. */
  tolerance?: number;
  /** How long the note has to stay there before it is called in tune. */
  holdMs?: number;
  /** How many readings the shown value is the middle one of. */
  window?: number;
  /** A gap in the sound shorter than this does not start the count again. */
  gapMs?: number;
  /**
   * How many cents past the tolerance a note that was within it may wander
   * before it stops counting. Without this a string sitting right on the edge
   * flips between in tune and not with every reading.
   */
  slack?: number;
}

export interface Steadied {
  /** The middle one of the last few readings, which a stray one cannot move. */
  cents: number;
  /** Within the tolerance right now. */
  close: boolean;
  /** Within the tolerance for long enough to believe it. */
  inTune: boolean;
}

/**
 * Calms the readings of one string down: single wild readings are ignored,
 * and "in tune" is only said once the note has stayed there for a moment.
 */
export class Steady {
  private readonly tolerance: number;
  private readonly holdMs: number;
  private readonly window: number;
  private readonly gapMs: number;
  private readonly slack: number;
  private readings: number[] = [];
  private closeSince: number | null = null;
  private lastAt = -Infinity;

  constructor({ tolerance = IN_TUNE_CENTS, holdMs = 500, window = 5, gapMs = 300, slack = 1.5 }: SteadyOptions = {}) {
    this.tolerance = tolerance;
    this.holdMs = holdMs;
    this.window = window;
    this.gapMs = gapMs;
    this.slack = slack;
  }

  /** Forget everything, as when another string is played. */
  reset(): void {
    this.readings = [];
    this.closeSince = null;
    this.lastAt = -Infinity;
  }

  /** Takes one reading at time `now` (milliseconds) and says where things stand. */
  push(cents: number, now: number): Steadied {
    if (now - this.lastAt > this.gapMs) this.reset();
    this.lastAt = now;

    this.readings.push(cents);
    if (this.readings.length > this.window) this.readings.shift();
    const sorted = [...this.readings].sort((a, b) => a - b);
    const middle = sorted[Math.floor(sorted.length / 2)]!;

    const edge = this.closeSince === null ? this.tolerance : this.tolerance + this.slack;
    const close = Math.abs(middle) <= edge;
    if (!close) this.closeSince = null;
    else if (this.closeSince === null) this.closeSince = now;

    return {
      cents: middle,
      close,
      inTune: this.closeSince !== null && now - this.closeSince >= this.holdMs,
    };
  }
}
