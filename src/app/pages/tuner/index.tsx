import { useCallback, useEffect, useId, useRef, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";

import { runningAudio } from "../../../audio/context.ts";
import { playNote } from "../../../audio/tone.ts";
import { midiToHz, noteName, noteOctave } from "../../../lib/notes.ts";
import { IN_TUNE_CENTS } from "../../../lib/steady.ts";
import { instrumentById, tuningById } from "../../../lib/tunings.ts";
import { useSettings } from "../../settings-context";
import { Icon, type IconName } from "../../shell/icons";
import { Page } from "../../shell/page";
import { rem, useTokens } from "../../theme";
import { ActionButton, Card, SwitchRow, focusRing } from "../../ui";
import { useWakeLock } from "../../use-wake-lock";
import { CentsMeter } from "./meter";
import { PickerButton, PickerSheet } from "./picker";
import { useTuner, type Reading, type TunerStatus } from "./use-tuner";

const PROBLEMS: Partial<Record<TunerStatus, string>> = {
  denied:
    "The microphone is blocked. Allow it for this site in your browser's settings, then try again.",
  "no-microphone": "No microphone was found on this device.",
  unsupported: "This browser can't use the microphone here. You can still tune by ear: tap a string to hear it.",
  failed: "The microphone could not be started.",
};

function vibrate(pattern: number | number[]) {
  // Phones that cannot buzz simply do not have this.
  if ("vibrate" in navigator) navigator.vibrate(pattern);
}

/** How far off a reading is, in words. */
function amount(reading: Reading): string {
  if (reading.close) return "In tune";
  const off = Math.round(Math.abs(reading.cents));
  const cents = off > 50 ? "Over 50 cents" : `${off} ${off === 1 ? "cent" : "cents"}`;
  return `${cents} ${reading.cents < 0 ? "flat" : "sharp"}`;
}

const hertz = (hz: number) => `${hz.toFixed(1)} Hz`;

export function Tuner() {
  const t = useTokens();
  const { settings, update } = useSettings();
  const instrument = instrumentById(settings.instrument);
  const tuning = tuningById(instrument, settings.tunings[instrument.id]);
  const strings = tuning?.strings ?? [];
  const spelling = tuning?.spelling;
  const stringsId = useId();

  const [picking, setPicking] = useState(false);
  const [locked, setLocked] = useState<number | null>(null);
  /** The string last played or tapped: the one that can be heard. */
  const [lastString, setLastString] = useState<number | null>(null);
  const [tuned, setTuned] = useState<ReadonlySet<number>>(new Set());
  // The same set, readable at once by the listening loop between two draws.
  const tunedNow = useRef(tuned);
  const markTuned = useCallback((next: ReadonlySet<number>) => {
    tunedNow.current = next;
    setTuned(next);
  }, []);

  const onTuned = useCallback(
    (string: number) => {
      if (tunedNow.current.has(string)) return;
      const after = new Set(tunedNow.current).add(string);
      markTuned(after);
      if (settings.vibrate) vibrate(after.size === strings.length ? [60, 80, 60, 80, 160] : 60);
    },
    [markTuned, settings.vibrate, strings.length],
  );

  const { status, reading, start, stop, muteFor, forget } = useTuner({
    strings,
    a4: settings.a4,
    locked,
    onTuned,
  });
  const listening = status === "listening";
  useWakeLock(listening);

  // Another instrument, tuning or pitch of A: the ticks no longer mean anything.
  const tuningKey = `${instrument.id}:${tuning?.id}:${settings.a4}`;
  useEffect(() => {
    setLocked(null);
    setLastString(null);
    markTuned(new Set());
    forget();
  }, [tuningKey, forget, markTuned]);

  const heard = reading?.string ?? null;
  useEffect(() => {
    if (heard !== null) setLastString(heard);
  }, [heard]);

  /** The string the screen is about: stayed on, being played, or played last. */
  const active = locked ?? heard ?? lastString;

  const stayOn = (string: number | null) => {
    setLocked(string);
    if (string !== null) setLastString(string);
  };

  const hear = async (string: number) => {
    const ctx = await runningAudio();
    // The tuner would otherwise listen to its own note.
    muteFor(playNote(ctx, midiToHz(strings[string]!, settings.a4)) + 200);
  };

  const allTuned = strings.length > 0 && tuned.size === strings.length;
  const problem = PROBLEMS[status];
  const faded = reading !== null && !reading.sounding;
  // What is being tuned to: the note heard, or the string that is stayed on.
  const targetMidi = reading?.midi ?? (locked !== null ? strings[locked]! : null);

  /** The word on the right of the advice: which way to turn, or that it is done. */
  const pill: { icon: IconName; words: string; solid?: boolean } | null = !reading
    ? { icon: "mic", words: "Listening" }
    : reading.inTune
      ? { icon: "check", words: "Done", solid: true }
      : reading.close
        ? null
        : reading.cents < 0
          ? { icon: "up", words: "Tune up" }
          : { icon: "down", words: "Tune down" };

  const hint =
    strings.length === 0
      ? listening && "Play or sing any note and the tuner names it."
      : !listening
        ? "Or tap a string to hear its note and tune by ear."
        : locked === null
          ? "Pluck any string and the tuner finds it. Tap a string to stay on it."
          : "Staying on this string. Tap it again to follow any string.";

  return (
    <Page
      title="Tuner"
      action={
        listening && (
          <ButtonBase
            onClick={stop}
            sx={{
              height: 44,
              padding: "0 14px",
              gap: "6px",
              borderRadius: "22px",
              color: t.ink2,
              fontFamily: "inherit",
              fontSize: rem(14),
              fontWeight: 500,
              ...focusRing(t.primary),
            }}
          >
            <Icon name="micOff" size={20} />
            <span>Stop listening</span>
          </ButtonBase>
        )
      }
    >
      <PickerButton instrument={instrument} tuning={tuning} onClick={() => setPicking(true)} />
      <PickerSheet
        open={picking}
        instrument={instrument}
        tuning={tuning}
        onInstrument={(id) => update({ instrument: id })}
        onTuning={(id) => update({ tunings: { ...settings.tunings, [instrument.id]: id } })}
        onClose={() => setPicking(false)}
      />

      {listening ? (
        <Card label="Pitch" sx={{ padding: "20px" }}>
          <Box sx={{ minHeight: 94, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            {targetMidi === null ? (
              <Box sx={{ display: "flex", color: t.field }}>
                <svg
                  width="72"
                  height="72"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  role="img"
                  aria-label="Listening"
                >
                  <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </Box>
            ) : (
              // Faint while it is only the string that is stayed on, or the last note heard.
              <Box sx={{ display: "flex", alignItems: "baseline", gap: "2px", opacity: reading?.sounding ? 1 : 0.4 }}>
                <Box
                  component="span"
                  sx={{
                    fontSize: rem(104),
                    fontWeight: 700,
                    lineHeight: 0.9,
                    letterSpacing: "-0.02em",
                    color: reading?.close ? t.primary : t.ink,
                  }}
                >
                  {noteName(targetMidi, spelling)}
                </Box>
                <Box component="span" sx={{ fontSize: rem(32), fontWeight: 500, color: t.ink2 }}>
                  {noteOctave(targetMidi)}
                </Box>
              </Box>
            )}
            <Box
              component="dl"
              sx={{
                margin: 0,
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                textAlign: "right",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {(
                [
                  ["Hearing", reading ? hertz(reading.hz) : "Nothing yet"],
                  ["Target", targetMidi === null ? null : hertz(midiToHz(targetMidi, settings.a4))],
                ] as const
              ).map(
                ([label, value]) =>
                  value && (
                    <div key={label}>
                      <Box component="dt" sx={{ fontSize: rem(13), lineHeight: rem(18), color: t.ink2 }}>
                        {label}
                      </Box>
                      <Box component="dd" sx={{ margin: 0, fontSize: rem(16), fontWeight: 500, lineHeight: rem(22) }}>
                        {value}
                      </Box>
                    </div>
                  ),
              )}
            </Box>
          </Box>

          <Box sx={{ marginTop: "16px" }}>
            <CentsMeter
              cents={reading?.cents ?? null}
              close={reading?.close ?? false}
              tolerance={IN_TUNE_CENTS}
              faded={faded}
            />
          </Box>

          <Box sx={{ height: "1px", margin: "16px 0", bgcolor: t.line }} />

          <Box
            role="status"
            sx={{ minHeight: 36, display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}
          >
            <Box
              component="span"
              sx={{
                fontSize: rem(20),
                fontWeight: 500,
                lineHeight: rem(26),
                fontVariantNumeric: "tabular-nums",
                color: reading?.close ? t.primary : t.ink,
              }}
            >
              {reading ? amount(reading) : strings.length > 0 ? "Pluck a string" : "Play a note"}
            </Box>
            {pill && (
              <Box
                component="span"
                sx={{
                  flex: "none",
                  height: 36,
                  boxSizing: "border-box",
                  padding: "0 14px 0 10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  borderRadius: "18px",
                  bgcolor: pill.solid ? t.primary : t.tint,
                  color: pill.solid ? t.onPrimary : t.primary,
                  fontSize: rem(15),
                  fontWeight: 500,
                }}
              >
                <Icon name={pill.icon} size={18} strokeWidth={2.5} />
                <span>{pill.words}</span>
              </Box>
            )}
          </Box>
        </Card>
      ) : (
        // Not listening: what the tuner needs, or what went wrong, and the way on.
        <Card label="Pitch" sx={{ padding: "20px", minHeight: 299, alignItems: "center", justifyContent: "center", gap: "16px" }}>
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: problem ? t.dangerTint : t.tint,
              color: problem ? t.danger : t.primary,
            }}
          >
            <Icon name={problem ? "warning" : "mic"} size={32} />
          </Box>
          <Box
            component="p"
            role={problem ? "alert" : undefined}
            sx={{ margin: 0, fontSize: rem(15), lineHeight: rem(22), textAlign: "center", textWrap: "pretty" }}
          >
            {problem ?? "The tuner listens through your microphone. What it hears stays on this device."}
          </Box>
          <ActionButton variant="filled" icon="mic" disabled={status === "starting"} onClick={start}>
            {problem ? "Try again" : "Start tuning"}
          </ActionButton>
        </Card>
      )}

      {strings.length > 0 && (
        <Card sx={{ padding: "12px 16px 16px" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Box component="h2" id={stringsId} sx={{ margin: 0, fontSize: rem(16), fontWeight: 500, lineHeight: rem(22) }}>
              Strings
            </Box>
            <SwitchRow
              label="Auto-detect"
              checked={locked === null}
              onChange={(auto) => stayOn(auto ? null : (active ?? 0))}
            />
          </Box>

          <Box
            role="group"
            aria-labelledby={stringsId}
            sx={{
              marginTop: "8px",
              padding: "4px",
              borderRadius: "14px",
              bgcolor: t.trough,
              display: "grid",
              gridTemplateColumns: `repeat(${strings.length}, minmax(0, 1fr))`,
              gap: "4px",
            }}
          >
            {strings.map((midi, index) => {
              const name = noteName(midi, spelling);
              const number = strings.length - index;
              const isTuned = tuned.has(index);
              const stayedOn = locked === index;
              const isActive = active === index;
              return (
                <ButtonBase
                  key={index}
                  aria-pressed={stayedOn}
                  aria-label={`String ${number}, ${name}${isTuned ? ", in tune" : ""}`}
                  onClick={() => stayOn(stayedOn ? null : index)}
                  sx={{
                    height: 56,
                    flexDirection: "column",
                    gap: "2px",
                    borderRadius: "10px",
                    // Solid for the string that is stayed on, raised for the
                    // one that merely sounded last.
                    bgcolor: stayedOn ? t.primary : isActive ? t.thumb : "transparent",
                    boxShadow: isActive && !stayedOn ? t.thumbShadow : "none",
                    color: stayedOn ? t.onPrimary : isActive ? t.primary : t.ink,
                    fontFamily: "inherit",
                    ...focusRing(t.primary),
                  }}
                >
                  <Box component="span" sx={{ fontSize: rem(18), fontWeight: 700, lineHeight: rem(22) }}>
                    {name}
                  </Box>
                  {isTuned ? (
                    <Box component="span" sx={{ display: "flex", color: stayedOn ? t.onPrimary : t.primary }}>
                      <Icon name="check" size={16} strokeWidth={3} />
                    </Box>
                  ) : (
                    <Box
                      component="span"
                      sx={{ fontSize: rem(12), lineHeight: rem(16), color: stayedOn ? t.onPrimary : t.ink2 }}
                    >
                      {number}
                    </Box>
                  )}
                </ButtonBase>
              );
            })}
          </Box>

          <ActionButton
            variant="outlined"
            icon="speaker"
            disabled={active === null}
            onClick={() => active !== null && void hear(active)}
            sx={{ marginTop: "12px" }}
          >
            {active === null ? "Hear a string" : `Hear the ${noteName(strings[active]!, spelling)} string`}
          </ActionButton>
        </Card>
      )}

      {allTuned ? (
        <Box
          role="status"
          sx={{
            boxSizing: "border-box",
            minHeight: 68,
            flex: "none",
            padding: "0 8px 0 16px",
            borderRadius: "16px",
            bgcolor: t.tint,
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <Box component="span" sx={{ display: "flex", color: t.primary }}>
            <Icon name="check" strokeWidth={2.5} />
          </Box>
          <Box component="span" sx={{ flex: 1, fontSize: rem(16), fontWeight: 500, lineHeight: rem(22) }}>
            All strings in tune
          </Box>
          <ButtonBase
            onClick={() => markTuned(new Set())}
            sx={{
              height: 44,
              padding: "0 12px",
              borderRadius: "12px",
              color: t.primary,
              fontFamily: "inherit",
              fontSize: rem(15),
              fontWeight: 500,
              ...focusRing(t.primary),
            }}
          >
            Start over
          </ButtonBase>
        </Box>
      ) : (
        hint && (
          <Box
            component="p"
            sx={{
              margin: 0,
              padding: "0 8px",
              fontSize: rem(13),
              lineHeight: rem(18),
              color: t.ink2,
              textAlign: "center",
              textWrap: "pretty",
            }}
          >
            {hint}
          </Box>
        )
      )}
    </Page>
  );
}
