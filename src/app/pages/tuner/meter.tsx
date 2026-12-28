import Box from "@mui/material/Box";

/** How many cents the scale shows either side of the middle. */
const RANGE = 50;

interface CentsMeterProps {
  /** Negative is flat. Null when nothing is heard. */
  cents: number | null;
  close: boolean;
}

/** A scale from 50 cents flat to 50 sharp, with a marker on it. */
export function CentsMeter({ cents, close }: CentsMeterProps) {
  const shown = cents === null ? 0 : Math.max(-RANGE, Math.min(RANGE, cents));

  return (
    <Box
      role="meter"
      aria-label="How far off, in cents"
      aria-valuemin={-RANGE}
      aria-valuemax={RANGE}
      aria-valuenow={cents === null ? undefined : Math.round(shown)}
      aria-valuetext={cents === null ? "Nothing heard" : undefined}
      sx={{ position: "relative", height: 40 }}
    >
      <Box sx={{ position: "absolute", left: 0, right: 0, top: 19, height: 2, bgcolor: "divider" }} />
      {/* The middle: where the marker has to end up. */}
      <Box sx={{ position: "absolute", left: "calc(50% - 1px)", top: 6, width: 2, height: 28, bgcolor: "text.secondary" }} />
      {cents !== null && (
        <Box
          sx={{
            position: "absolute",
            top: 8,
            left: `calc(${50 + (shown / RANGE) * 50}% - 6px)`,
            width: 12,
            height: 24,
            borderRadius: 1,
            bgcolor: close ? "success.main" : "warning.main",
            transition: "left 80ms linear",
          }}
        />
      )}
    </Box>
  );
}
