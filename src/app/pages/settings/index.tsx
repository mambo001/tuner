import { useId } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useColorScheme } from "@mui/material/styles";

import { DEFAULT_A4 } from "../../../lib/notes.ts";
import { MAX_A4, MIN_A4 } from "../../../lib/settings.ts";
import { useSettings } from "../../settings-context";
import { Page } from "../../shell/page";
import { rem, useTokens } from "../../theme";
import { Card, Choices, RoundButton, SwitchRow, focusRing } from "../../ui";

const CAN_VIBRATE = typeof navigator !== "undefined" && "vibrate" in navigator;

type Mode = "system" | "light" | "dark";

export function Settings() {
  const t = useTokens();
  const { settings, update } = useSettings();
  const { mode, setMode } = useColorScheme();
  const pitchId = useId();
  const themeId = useId();
  const setA4 = (a4: number) => update({ a4: Math.min(MAX_A4, Math.max(MIN_A4, a4)) });

  const heading = { margin: 0, fontSize: rem(16), fontWeight: 500, lineHeight: rem(22) };
  const note = { margin: 0, fontSize: rem(13), lineHeight: rem(18), color: t.ink2 };

  return (
    <Page title="Settings">
      <Card sx={{ gap: "12px" }}>
        <Box sx={{ minHeight: 44, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Box component="h2" id={pitchId} sx={heading}>
            Pitch of A
          </Box>
          {settings.a4 !== DEFAULT_A4 && (
            <ButtonBase
              onClick={() => setA4(DEFAULT_A4)}
              sx={{
                height: 44,
                padding: "0 12px",
                borderRadius: "10px",
                color: t.primary,
                fontFamily: "inherit",
                fontSize: rem(15),
                fontWeight: 500,
                ...focusRing(t.primary),
              }}
            >
              Back to 440
            </ButtonBase>
          )}
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
          <RoundButton
            label="Lower the pitch of A"
            icon="minus"
            disabled={settings.a4 <= MIN_A4}
            onClick={() => setA4(settings.a4 - 1)}
          />
          <Box
            component="output"
            aria-labelledby={pitchId}
            sx={{ fontSize: rem(32), fontWeight: 700, lineHeight: rem(40), fontVariantNumeric: "tabular-nums" }}
          >
            {settings.a4} Hz
          </Box>
          <RoundButton
            label="Raise the pitch of A"
            icon="plus"
            disabled={settings.a4 >= MAX_A4}
            onClick={() => setA4(settings.a4 + 1)}
          />
        </Box>
        <Box component="p" sx={note}>
          440 Hz is what nearly all music is tuned to. Change it only to match a piano or a recording that is tuned
          differently.
        </Box>
      </Card>

      <Card>
        <SwitchRow
          label="Buzz when a string is in tune"
          checked={settings.vibrate && CAN_VIBRATE}
          disabled={!CAN_VIBRATE}
          onChange={(vibrate) => update({ vibrate })}
        />
        {!CAN_VIBRATE && (
          <Box component="p" sx={note}>
            This device does not let a web app vibrate.
          </Box>
        )}
      </Card>

      <Card sx={{ gap: "12px" }}>
        <Box component="h2" id={themeId} sx={heading}>
          Theme
        </Box>
        <Choices<Mode>
          labelledBy={themeId}
          value={mode ?? "system"}
          choices={[
            { value: "system", label: "System" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
          onChange={setMode}
        />
      </Card>

      <Box component="p" sx={{ ...note, padding: "0 8px", textAlign: "center", textWrap: "pretty" }}>
        No ads and no account. What the microphone hears is worked out on this device and never sent anywhere.
      </Box>
    </Page>
  );
}
