import { useEffect } from "react";

/**
 * Keeps the screen from dimming while `active`, where the browser can. A lock
 * is lost whenever the app goes to the background, so it is asked for again
 * on coming back.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let over = false;

    const request = async () => {
      try {
        const granted = await navigator.wakeLock.request("screen");
        if (over) void granted.release();
        else sentinel = granted;
      } catch {
        // Refused, as on a low battery: the screen then dims as usual.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };

    void request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", onVisible);
      void sentinel?.release();
    };
  }, [active]);
}
