import Box from "@mui/material/Box";

import { rem, useTokens } from "../../theme";

/** How many cents the scale shows either side of the middle. */
const RANGE = 50;
/** Where the scale runs from and to in the drawing, and its middle. */
const LEFT = 9;
const RIGHT = 309;
const MIDDLE = (LEFT + RIGHT) / 2;
const PER_CENT = (RIGHT - LEFT) / (2 * RANGE);

interface CentsMeterProps {
  /** Negative is flat. Null when nothing is heard. */
  cents: number | null;
  close: boolean;
  /** How many cents either side count as in tune: the shaded middle. */
  tolerance: number;
  /** The note has died away and this is the last thing heard. */
  faded: boolean;
}

/** A scale from 50 cents flat to 50 sharp, with a marker on it. */
export function CentsMeter({ cents, close, tolerance, faded }: CentsMeterProps) {
  const t = useTokens();
  const shown = cents === null ? 0 : Math.max(-RANGE, Math.min(RANGE, cents));
  const ticks = [-50, -40, -30, -20, -10, 10, 20, 30, 40, 50];

  return (
    <Box
      role="meter"
      aria-label="How far off, in cents"
      aria-valuemin={-RANGE}
      aria-valuemax={RANGE}
      aria-valuenow={cents === null ? undefined : Math.round(shown)}
      aria-valuetext={cents === null ? "Nothing heard" : undefined}
    >
      <svg viewBox="0 0 318 56" aria-hidden="true" style={{ display: "block", width: "100%", height: "auto" }}>
        <rect
          x={MIDDLE - tolerance * PER_CENT}
          y="12"
          width={2 * tolerance * PER_CENT}
          height="32"
          rx="8"
          fill={t.tint}
        />
        <line x1={LEFT} y1="28" x2={RIGHT} y2="28" stroke={t.line} strokeWidth="2" strokeLinecap="round" />
        <g stroke={t.field} strokeWidth="1.5" strokeLinecap="round">
          {ticks.map((tick) => {
            const x = MIDDLE + tick * PER_CENT;
            const end = Math.abs(tick) === RANGE;
            return <line key={tick} x1={x} y1={end ? 20 : 22} x2={x} y2={end ? 36 : 34} />;
          })}
        </g>
        <line x1={MIDDLE} y1="10" x2={MIDDLE} y2="46" stroke={t.primary} strokeWidth="2.5" strokeLinecap="round" />
        {cents !== null && (
          <g
            opacity={faded ? 0.4 : 1}
            style={{ transform: `translateX(${shown * PER_CENT}px)`, transition: "transform 80ms linear" }}
          >
            <circle cx={MIDDLE} cy="28" r="11" fill={close ? t.primary : t.marker} stroke={t.surface} strokeWidth="3" />
            {close && (
              <path
                d={`M${MIDDLE - 4.5} 28.5l3 3 6-6.5`}
                fill="none"
                stroke={t.onPrimary}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>
        )}
      </svg>
      <Box
        aria-hidden="true"
        sx={{
          marginTop: "4px",
          display: "flex",
          justifyContent: "space-between",
          fontSize: rem(13),
          lineHeight: rem(18),
          color: t.ink2,
        }}
      >
        <span>Flat</span>
        <span>In tune</span>
        <span>Sharp</span>
      </Box>
    </Box>
  );
}
