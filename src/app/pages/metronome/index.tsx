import { useRef } from "react";
import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";

import { MAX_BPM, METERS, MIN_BPM, clampBpm, meterById, tapTempo } from "../../../lib/metronome.ts";
import { useSettings } from "../../settings-context";
import { Page } from "../../shell/page";
import { rem, useTokens } from "../../theme";
import { ActionButton, Card, Choices, IconButton } from "../../ui";
import { useWakeLock } from "../../use-wake-lock";
import { useMetronome } from "./use-metronome";

export function Metronome() {
  const t = useTokens();
  const { settings, update } = useSettings();
  const meter = meterById(settings.meter);
  const { running, beat, start, stop } = useMetronome(settings.bpm, meter);
  useWakeLock(running);

  const taps = useRef<number[]>([]);
  const setBpm = (bpm: number) => update({ bpm: clampBpm(bpm) });
  const tap = () => {
    taps.current = [...taps.current.slice(-7), performance.now()];
    const tapped = tapTempo(taps.current);
    if (tapped !== null) setBpm(tapped);
  };

  return (
    <Page title="Metronome">
      <Card label="Tempo" sx={{ padding: "20px", alignItems: "center" }}>
        <Box
          component="output"
          aria-label="Tempo"
          sx={{
            fontSize: rem(104),
            fontWeight: 700,
            lineHeight: 0.9,
            letterSpacing: "-0.02em",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {settings.bpm}
        </Box>
        <Box sx={{ marginTop: "8px", fontSize: rem(13), lineHeight: rem(18), color: t.ink2 }}>beats a minute</Box>

        <Box
          role="img"
          aria-label={beat === null ? "Stopped" : `Beat ${beat + 1} of ${meter.beats}`}
          sx={{ height: 24, marginTop: "20px", display: "flex", alignItems: "center", gap: "12px" }}
        >
          {Array.from({ length: meter.beats }, (_, index) => {
            const size = index === 0 ? 20 : 16;
            return (
              <Box
                key={index}
                sx={{
                  width: size,
                  height: size,
                  boxSizing: "border-box",
                  borderRadius: "50%",
                  border: `2px solid ${beat === index ? t.primary : t.field}`,
                  bgcolor: beat === index ? t.primary : "transparent",
                }}
              />
            );
          })}
        </Box>

        <Box sx={{ alignSelf: "stretch", marginTop: "20px", display: "flex", alignItems: "center", gap: "16px" }}>
          <IconButton label="Slower" icon="minus" onClick={() => setBpm(settings.bpm - 1)} />
          <Slider
            aria-label="Tempo"
            min={MIN_BPM}
            max={MAX_BPM}
            value={settings.bpm}
            onChange={(_, value) => setBpm(value as number)}
            sx={{
              height: 4,
              "& .MuiSlider-rail": { color: t.trough, opacity: 1 },
              "& .MuiSlider-track": { border: 0 },
              "& .MuiSlider-thumb": {
                width: 24,
                height: 24,
                boxSizing: "border-box",
                border: `3px solid ${t.surface}`,
                boxShadow: "0 1px 3px rgba(18, 22, 22, 0.35)",
                "&::before": { boxShadow: "none" },
              },
            }}
          />
          <IconButton label="Faster" icon="plus" onClick={() => setBpm(settings.bpm + 1)} />
        </Box>
      </Card>

      <Choices
        label="Time signature"
        value={meter.id}
        choices={METERS.map((choice) => ({ value: choice.id, label: choice.id }))}
        onChange={(id) => update({ meter: id })}
      />

      <ActionButton variant="outlined" onClick={tap}>
        Tap tempo
      </ActionButton>

      <Box sx={{ marginTop: "auto" }}>
        <ActionButton variant={running ? "ink" : "filled"} icon={running ? "stop" : "play"} onClick={() => (running ? stop() : void start())}>
          {running ? "Stop" : "Start"}
        </ActionButton>
      </Box>
    </Page>
  );
}
