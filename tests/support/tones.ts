import fs from "node:fs";
import path from "node:path";

/** Where the sound files for the pretend microphone are written. */
export const TONE_DIR = path.join(import.meta.dirname, "..", ".tones");

const RATE = 48_000;

/**
 * Writes a steady note with a few overtones as a WAV file. The browser plays
 * the file round and round as its microphone, so `seconds` has to hold a
 * whole number of the note's waves, or every lap would click.
 */
function writeTone(name: string, hz: number, seconds: number): string {
  const count = RATE * seconds;
  const data = Buffer.alloc(44 + count * 2);
  data.write("RIFF", 0);
  data.writeUInt32LE(36 + count * 2, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20); // plain samples
  data.writeUInt16LE(1, 22); // one channel
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(count * 2, 40);

  for (let i = 0; i < count; i++) {
    let sample = 0;
    for (let n = 1; n <= 6; n++) sample += Math.sin((2 * Math.PI * n * hz * i) / RATE) / n;
    data.writeInt16LE(Math.round(sample * 0.3 * 32_767), 44 + i * 2);
  }

  fs.mkdirSync(TONE_DIR, { recursive: true });
  const file = path.join(TONE_DIR, name);
  fs.writeFileSync(file, data);
  return file;
}

/** A guitar's A string, exactly in tune. */
export const IN_TUNE = { file: path.join(TONE_DIR, "a-in-tune.wav"), hz: 110, seconds: 1 };
/** The same string about 12 cents flat: 437 whole waves in four seconds. */
export const FLAT = { file: path.join(TONE_DIR, "a-flat-12.wav"), hz: 109.25, seconds: 4 };

export function writeTones(): void {
  for (const tone of [IN_TUNE, FLAT]) writeTone(path.basename(tone.file), tone.hz, tone.seconds);
}
