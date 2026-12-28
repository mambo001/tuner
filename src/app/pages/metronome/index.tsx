import { useRef } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Slider from "@mui/material/Slider";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";

import { MAX_BPM, METERS, MIN_BPM, clampBpm, meterById, tapTempo } from "../../../lib/metronome.ts";
import { useSettings } from "../../settings-context";
import { Page } from "../../shell/page";
import { useWakeLock } from "../../use-wake-lock";
import { useMetronome } from "./use-metronome";

export function Metronome() {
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
      <Box sx={{ textAlign: "center" }}>
        <Typography component="p" sx={{ fontSize: 96, lineHeight: 1.1, fontWeight: 500 }}>
          {settings.bpm}
        </Typography>
        <Typography component="p" color="text.secondary">
          beats a minute
        </Typography>
      </Box>

      <Box
        role="img"
        aria-label={beat === null ? "Stopped" : `Beat ${beat + 1} of ${meter.beats}`}
        sx={{ display: "flex", justifyContent: "center", gap: 1.5, paddingY: 1 }}
      >
        {Array.from({ length: meter.beats }, (_, index) => (
          <Box
            key={index}
            sx={{
              width: index === 0 ? 20 : 16,
              height: index === 0 ? 20 : 16,
              alignSelf: "center",
              borderRadius: "50%",
              border: 2,
              borderColor: "primary.main",
              bgcolor: beat === index ? "primary.main" : "transparent",
            }}
          />
        ))}
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Button variant="outlined" aria-label="Slower" onClick={() => setBpm(settings.bpm - 1)} sx={{ minWidth: 48, minHeight: 48 }}>
          −
        </Button>
        <Slider
          aria-label="Tempo"
          min={MIN_BPM}
          max={MAX_BPM}
          value={settings.bpm}
          onChange={(_, value) => setBpm(value as number)}
        />
        <Button variant="outlined" aria-label="Faster" onClick={() => setBpm(settings.bpm + 1)} sx={{ minWidth: 48, minHeight: 48 }}>
          +
        </Button>
      </Box>

      <ToggleButtonGroup
        exclusive
        fullWidth
        aria-label="Time signature"
        value={meter.id}
        onChange={(_, value: string | null) => value && update({ meter: value })}
      >
        {METERS.map((choice) => (
          <ToggleButton key={choice.id} value={choice.id}>
            {choice.id}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <Button variant="outlined" size="large" onClick={tap}>
        Tap tempo
      </Button>

      <Box sx={{ marginTop: "auto" }}>
        <Button
          fullWidth
          variant="contained"
          size="large"
          color={running ? "inherit" : "primary"}
          onClick={() => (running ? stop() : void start())}
        >
          {running ? "Stop" : "Start"}
        </Button>
      </Box>
    </Page>
  );
}
