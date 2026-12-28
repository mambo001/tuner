import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useColorScheme } from "@mui/material/styles";

import { DEFAULT_A4 } from "../../../lib/notes.ts";
import { MAX_A4, MIN_A4 } from "../../../lib/settings.ts";
import { useSettings } from "../../settings-context";
import { Page } from "../../shell/page";

const CAN_VIBRATE = typeof navigator !== "undefined" && "vibrate" in navigator;

export function Settings() {
  const { settings, update } = useSettings();
  const { mode, setMode } = useColorScheme();
  const setA4 = (a4: number) => update({ a4: Math.min(MAX_A4, Math.max(MIN_A4, a4)) });

  return (
    <Page title="Settings">
      <Box component="section" aria-labelledby="pitch-heading">
        <Typography id="pitch-heading" component="h2" variant="subtitle1">
          Pitch of A
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, marginY: 1 }}>
          <Button
            variant="outlined"
            aria-label="Lower the pitch of A"
            disabled={settings.a4 <= MIN_A4}
            onClick={() => setA4(settings.a4 - 1)}
            sx={{ minWidth: 48, minHeight: 48 }}
          >
            −
          </Button>
          <Typography component="output" aria-label="Pitch of A" variant="h5" sx={{ minWidth: 96, textAlign: "center" }}>
            {settings.a4} Hz
          </Typography>
          <Button
            variant="outlined"
            aria-label="Raise the pitch of A"
            disabled={settings.a4 >= MAX_A4}
            onClick={() => setA4(settings.a4 + 1)}
            sx={{ minWidth: 48, minHeight: 48 }}
          >
            +
          </Button>
          {settings.a4 !== DEFAULT_A4 && <Button onClick={() => setA4(DEFAULT_A4)}>Back to 440</Button>}
        </Box>
        <Typography variant="body2" color="text.secondary">
          440 Hz is what nearly all music is tuned to. Change it only to match a piano or a recording that is tuned
          differently.
        </Typography>
      </Box>

      <Box component="section">
        <FormControlLabel
          control={
            <Switch
              checked={settings.vibrate && CAN_VIBRATE}
              disabled={!CAN_VIBRATE}
              onChange={(event) => update({ vibrate: event.target.checked })}
            />
          }
          label="Buzz when a string is in tune"
        />
        {!CAN_VIBRATE && (
          <Typography variant="body2" color="text.secondary">
            This device does not let a web app vibrate.
          </Typography>
        )}
      </Box>

      <Box component="section" aria-labelledby="theme-heading">
        <Typography id="theme-heading" component="h2" variant="subtitle1" sx={{ marginBottom: 1 }}>
          Theme
        </Typography>
        <ToggleButtonGroup
          exclusive
          fullWidth
          aria-labelledby="theme-heading"
          value={mode ?? "system"}
          onChange={(_, value: "system" | "light" | "dark" | null) => value && setMode(value)}
        >
          <ToggleButton value="system">System</ToggleButton>
          <ToggleButton value="light">Light</ToggleButton>
          <ToggleButton value="dark">Dark</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Typography variant="body2" color="text.secondary">
        No ads and no account. What the microphone hears is worked out on this device and never sent anywhere.
      </Typography>
    </Page>
  );
}
