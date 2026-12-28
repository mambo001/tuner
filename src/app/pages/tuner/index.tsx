import { useCallback, useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import NativeSelect from "@mui/material/NativeSelect";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";

import { runningAudio } from "../../../audio/context.ts";
import { playNote } from "../../../audio/tone.ts";
import { midiToHz, noteName, noteOctave } from "../../../lib/notes.ts";
import { INSTRUMENTS, instrumentById, tuningById, type InstrumentId } from "../../../lib/tunings.ts";
import { useSettings } from "../../settings-context";
import { Page } from "../../shell/page";
import { useWakeLock } from "../../use-wake-lock";
import { CentsMeter } from "./meter";
import { useTuner, type Reading, type TunerStatus } from "./use-tuner";

const PROBLEMS: Partial<Record<TunerStatus, string>> = {
  denied:
    "The microphone is blocked. Allow it for this site in your browser's settings, then try again.",
  "no-microphone": "No microphone was found on this device.",
  unsupported: "This browser can't use the microphone here. You can still tune by ear with the notes below.",
  failed: "The microphone could not be started.",
};

function vibrate(pattern: number | number[]) {
  // Phones that cannot buzz simply do not have this.
  if ("vibrate" in navigator) navigator.vibrate(pattern);
}

/** What to do about a reading, in words. */
function advice(reading: Reading): string {
  if (reading.close) return "In tune";
  const off = Math.round(Math.abs(reading.cents));
  const amount = off > 50 ? "More than 50 cents" : `${off} ${off === 1 ? "cent" : "cents"}`;
  return reading.cents < 0 ? `${amount} flat. Tune up.` : `${amount} sharp. Tune down.`;
}

export function Tuner() {
  const { settings, update } = useSettings();
  const instrument = instrumentById(settings.instrument);
  const tuning = tuningById(instrument, settings.tunings[instrument.id]);
  const strings = tuning?.strings ?? [];
  const spelling = tuning?.spelling;

  const [locked, setLocked] = useState<number | null>(null);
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
  useWakeLock(status === "listening");

  // Another instrument, tuning or pitch of A: the ticks no longer mean anything.
  const tuningKey = `${instrument.id}:${tuning?.id}:${settings.a4}`;
  useEffect(() => {
    setLocked(null);
    markTuned(new Set());
    forget();
  }, [tuningKey, forget, markTuned]);

  const hear = async (string: number) => {
    const ctx = await runningAudio();
    // The tuner would otherwise listen to its own note.
    muteFor(playNote(ctx, midiToHz(strings[string]!, settings.a4)) + 200);
  };

  const allTuned = strings.length > 0 && tuned.size === strings.length;
  const problem = PROBLEMS[status];

  return (
    <Page title="Tuner">
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        aria-label="Instrument"
        value={instrument.id}
        onChange={(_, value: InstrumentId | null) => value && update({ instrument: value })}
      >
        {INSTRUMENTS.map((choice) => (
          <ToggleButton key={choice.id} value={choice.id}>
            {choice.name}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      {tuning && (
        <NativeSelect
          value={tuning.id}
          onChange={(event) =>
            update({ tunings: { ...settings.tunings, [instrument.id]: event.target.value } })
          }
          inputProps={{ "aria-label": "Tuning" }}
        >
          {instrument.tunings.map((choice) => (
            <option key={choice.id} value={choice.id}>
              {choice.name} ({choice.strings.map((midi) => noteName(midi, choice.spelling)).join(" ")})
            </option>
          ))}
        </NativeSelect>
      )}

      <Box
        role="status"
        aria-label="Reading"
        sx={{ textAlign: "center", opacity: reading && !reading.sounding ? 0.5 : 1 }}
      >
        <Typography component="p" sx={{ fontSize: 96, lineHeight: 1.1, fontWeight: 500 }}>
          {reading ? noteName(reading.midi, spelling) : "·"}
          {reading && (
            <Box component="sub" sx={{ fontSize: 28, fontWeight: 400 }}>
              {noteOctave(reading.midi)}
            </Box>
          )}
        </Typography>
        <Typography component="p" variant="h6" color={reading?.close ? "success.main" : "text.primary"}>
          {reading ? advice(reading) : status === "listening" ? "Pluck a string" : "Not listening"}
        </Typography>
        <Typography component="p" variant="body2" color="text.secondary">
          {reading ? `${reading.hz.toFixed(1)} Hz` : "\u00a0"}
        </Typography>
      </Box>

      <CentsMeter cents={reading?.cents ?? null} close={reading?.close ?? false} />

      {strings.length > 0 && (
        <Box>
          <Box role="group" aria-label="Strings" sx={{ display: "flex", gap: 1 }}>
            {strings.map((midi, index) => {
              const name = noteName(midi, spelling);
              const number = strings.length - index;
              const isTuned = tuned.has(index);
              return (
                <Button
                  key={index}
                  variant={locked === index ? "contained" : "outlined"}
                  color={isTuned ? "success" : "primary"}
                  aria-pressed={locked === index}
                  aria-label={`String ${number}, ${name}${isTuned ? ", in tune" : ""}`}
                  onClick={() => setLocked(locked === index ? null : index)}
                  sx={{ flex: 1, minWidth: 0, minHeight: 56, fontSize: 18, textTransform: "none" }}
                >
                  {name}
                  {isTuned && " ✓"}
                </Button>
              );
            })}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ marginTop: 1 }}>
            {locked === null
              ? "Pluck any string and the tuner finds it. Tap a string to stay on it."
              : "Staying on this string. Tap it again to follow any string."}
          </Typography>
          {locked !== null && (
            <Button onClick={() => void hear(locked)} sx={{ marginTop: 1 }}>
              Hear the {noteName(strings[locked]!, spelling)} string
            </Button>
          )}
        </Box>
      )}

      {allTuned && (
        <Alert
          severity="success"
          action={
            <Button color="inherit" size="small" onClick={() => markTuned(new Set())}>
              Start over
            </Button>
          }
        >
          All strings in tune
        </Alert>
      )}

      {problem && <Alert severity="warning">{problem}</Alert>}

      <Box sx={{ marginTop: "auto" }}>
        {status === "listening" ? (
          <Button fullWidth variant="outlined" onClick={stop}>
            Stop listening
          </Button>
        ) : (
          <Button fullWidth variant="contained" size="large" disabled={status === "starting"} onClick={start}>
            {status === "idle" || status === "starting" ? "Start tuning" : "Try again"}
          </Button>
        )}
      </Box>
    </Page>
  );
}
