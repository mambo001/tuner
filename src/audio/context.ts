let context: AudioContext | null = null;

/** The one audio context of the app, made on first use. */
export function audioContext(): AudioContext {
  context ??= new AudioContext({ latencyHint: "interactive" });
  return context;
}

/**
 * The context, running. A browser only lets sound start after a tap, so this
 * is called from a button's handler.
 */
export async function runningAudio(): Promise<AudioContext> {
  const ctx = audioContext();
  if (ctx.state !== "running") await ctx.resume();
  return ctx;
}
