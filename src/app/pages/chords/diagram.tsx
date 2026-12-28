import { fretWindow, type Chord } from "../../../lib/chords.ts";
import { useTokens } from "../../theme";

const STRING_GAP = 34;
const FRET_GAP = 42;
const LEFT = 44;
const TOP = 34;

/** A chord box: strings run down, frets across, a dot where a finger goes. */
export function ChordDiagram({ chord }: { chord: Chord }) {
  const t = useTokens();
  const { first, last } = fretWindow(chord.frets);
  const frets = last - first + 1;
  const width = STRING_GAP * (chord.frets.length - 1);
  const height = FRET_GAP * frets;
  const spoken = chord.frets.map((fret) => (fret === null ? "not played" : fret === 0 ? "open" : `fret ${fret}`));

  return (
    <svg
      role="img"
      aria-label={`${chord.name}: ${spoken.join(", ")}`}
      // As much room right of the strings as left of them, so the box sits in the middle.
      viewBox={`0 0 ${2 * LEFT + width} ${TOP + height + 12}`}
      style={{ width: "100%", maxWidth: (2 * LEFT + width) * 1.05, alignSelf: "center" }}
    >
      {/* The nut, or how far up the neck the box starts. */}
      {first === 1 ? (
        <rect x={LEFT - 1} y={TOP - 5} width={width + 2} height={5} rx="1" fill={t.ink} />
      ) : (
        <text x={LEFT - 12} y={TOP + FRET_GAP / 2 + 5} textAnchor="end" fontSize="14" fontWeight="500" fill={t.ink2}>
          {first}fr
        </text>
      )}
      {Array.from({ length: frets + 1 }, (_, fret) => (
        <line key={fret} x1={LEFT} x2={LEFT + width} y1={TOP + fret * FRET_GAP} y2={TOP + fret * FRET_GAP} stroke={t.field} strokeWidth="1" />
      ))}
      {chord.frets.map((fret, string) => {
        const x = LEFT + string * STRING_GAP;
        return (
          <g key={string}>
            <line x1={x} x2={x} y1={TOP} y2={TOP + height} stroke={t.ink} strokeWidth="1.5" />
            {fret === null && (
              <path d={`M${x - 5} ${TOP - 21}l10 10m0 -10l-10 10`} stroke={t.ink2} strokeWidth="2" strokeLinecap="round" fill="none" />
            )}
            {fret === 0 && <circle cx={x} cy={TOP - 16} r="5.5" stroke={t.ink2} strokeWidth="2" fill="none" />}
            {fret !== null && fret > 0 && (
              <circle cx={x} cy={TOP + (fret - first + 0.5) * FRET_GAP} r="12" fill={t.primary} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
