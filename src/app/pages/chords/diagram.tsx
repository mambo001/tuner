import { fretWindow, type Chord } from "../../../lib/chords.ts";
import { useTokens } from "../../theme";

const STRING_GAP = 28;
const FRET_GAP = 36;
const SIDE = 30;
const TOP = 36;

interface ChordDiagramProps {
  chord: Chord;
  /** What each open string is called, written under it. */
  stringNames: readonly string[];
}

/** A chord box: strings run down, frets across, a dot where a finger goes. */
export function ChordDiagram({ chord, stringNames }: ChordDiagramProps) {
  const t = useTokens();
  const { first, last } = fretWindow(chord.frets);
  const frets = last - first + 1;
  const width = STRING_GAP * (chord.frets.length - 1);
  const height = FRET_GAP * frets;
  const boxWidth = 2 * SIDE + width;
  const spoken = chord.frets.map((fret) => (fret === null ? "not played" : fret === 0 ? "open" : `fret ${fret}`));

  return (
    <svg
      role="img"
      aria-label={`${chord.name}: ${spoken.join(", ")}`}
      viewBox={`0 0 ${boxWidth} ${TOP + height + 26}`}
      style={{ display: "block", width: boxWidth * 0.85, maxWidth: "100%", height: "auto", flex: "none" }}
    >
      {/* The nut, or how far up the neck the box starts. */}
      {first === 1 ? (
        <rect x={SIDE - 1} y={TOP - 5} width={width + 2} height={5} fill={t.ink} />
      ) : (
        <text x={SIDE - 9} y={TOP + FRET_GAP / 2 + 4} textAnchor="end" fontSize="12" fontWeight="500" fill={t.ink2}>
          {first}fr
        </text>
      )}
      {Array.from({ length: frets + 1 }, (_, fret) => (
        <line
          key={fret}
          x1={SIDE}
          x2={SIDE + width}
          y1={TOP + fret * FRET_GAP}
          y2={TOP + fret * FRET_GAP}
          stroke={t.field}
          strokeWidth="1"
        />
      ))}
      {chord.frets.map((fret, string) => {
        const x = SIDE + string * STRING_GAP;
        return (
          <g key={string}>
            <line x1={x} x2={x} y1={TOP} y2={TOP + height} stroke={t.ink} strokeWidth="1.5" />
            {fret === null && (
              <path d={`M${x - 5} 13l10 10M${x + 5} 13l-10 10`} stroke={t.ink} strokeWidth="1.75" strokeLinecap="round" />
            )}
            {fret === 0 && <circle cx={x} cy="18" r="5.5" fill="none" stroke={t.ink} strokeWidth="1.75" />}
            {fret !== null && fret > 0 && (
              <circle cx={x} cy={TOP + (fret - first + 0.5) * FRET_GAP} r="10" fill={t.primary} />
            )}
            <text x={x} y={TOP + height + 20} textAnchor="middle" fontSize="12" fill={t.ink2} aria-hidden="true">
              {stringNames[string]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
