import { useState } from "react";
import Button from "@mui/material/Button";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";

import { runningAudio } from "../../../audio/context.ts";
import { strum } from "../../../audio/tone.ts";
import { CHORD_TYPES, ROOTS, chord, type ChordInstrument, type Root } from "../../../lib/chords.ts";
import { midiToHz } from "../../../lib/notes.ts";
import { useSettings } from "../../settings-context";
import { Page } from "../../shell/page";
import { ChordDiagram } from "./diagram";

export function Chords() {
  const { settings, update } = useSettings();
  const [root, setRoot] = useState<Root>("C");
  const [type, setType] = useState("major");
  const shown = chord(settings.chordInstrument, root, type);
  const typeName = CHORD_TYPES.find((candidate) => candidate.id === type)!.name;

  const play = async () => {
    const ctx = await runningAudio();
    const notes = shown.notes.filter((note): note is number => note !== null);
    strum(ctx, notes.map((note) => midiToHz(note, settings.a4)));
  };

  return (
    <Page title="Chords">
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        aria-label="Instrument"
        value={settings.chordInstrument}
        onChange={(_, value: ChordInstrument | null) => value && update({ chordInstrument: value })}
      >
        <ToggleButton value="guitar">Guitar</ToggleButton>
        <ToggleButton value="ukulele">Ukulele</ToggleButton>
      </ToggleButtonGroup>

      <ToggleButtonGroup
        exclusive
        aria-label="Root"
        value={root}
        onChange={(_, value: Root | null) => value && setRoot(value)}
        sx={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)" }}
      >
        {ROOTS.map((choice) => (
          <ToggleButton key={choice} value={choice} sx={{ textTransform: "none", minHeight: 44 }}>
            {choice}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <ToggleButtonGroup
        exclusive
        fullWidth
        aria-label="Chord type"
        value={type}
        onChange={(_, value: string | null) => value && setType(value)}
      >
        {CHORD_TYPES.map((choice) => (
          <ToggleButton key={choice.id} value={choice.id} aria-label={choice.name} sx={{ textTransform: "none", minHeight: 44 }}>
            {choice.suffix || "maj"}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <Typography component="h2" variant="h4" sx={{ textAlign: "center" }}>
        {shown.name}
        <Typography component="span" color="text.secondary" sx={{ display: "block" }}>
          {root} {typeName.toLowerCase()}
        </Typography>
      </Typography>

      <ChordDiagram chord={shown} />

      <Button variant="contained" size="large" onClick={() => void play()} sx={{ marginTop: "auto" }}>
        Play chord
      </Button>
    </Page>
  );
}
