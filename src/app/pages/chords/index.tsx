import { useState } from "react";
import Box from "@mui/material/Box";

import { runningAudio } from "../../../audio/context.ts";
import { strum } from "../../../audio/tone.ts";
import {
  CHORD_TYPES,
  ROOTS,
  chord,
  openStrings,
  type ChordInstrument,
  type Root,
} from "../../../lib/chords.ts";
import { midiToHz, noteName } from "../../../lib/notes.ts";
import { useSettings } from "../../settings-context";
import { Page } from "../../shell/page";
import { rem, useTokens } from "../../theme";
import { ActionButton, Card, Choices } from "../../ui";
import { ChordDiagram } from "./diagram";

export function Chords() {
  const t = useTokens();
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
      <Choices<ChordInstrument>
        label="Instrument"
        value={settings.chordInstrument}
        choices={[
          { value: "guitar", label: "Guitar" },
          { value: "ukulele", label: "Ukulele" },
        ]}
        onChange={(chordInstrument) => update({ chordInstrument })}
      />

      <Choices<Root>
        label="Root"
        columns={6}
        value={root}
        choices={ROOTS.map((choice) => ({ value: choice, label: choice }))}
        onChange={setRoot}
      />

      <Choices
        label="Chord type"
        value={type}
        choices={CHORD_TYPES.map((choice) => ({
          value: choice.id,
          label: choice.suffix || "maj",
          spoken: choice.name,
        }))}
        onChange={setType}
      />

      <Card sx={{ flex: 1, padding: "20px", alignItems: "center", justifyContent: "center", gap: "12px" }}>
        <Box component="h2" sx={{ margin: 0, textAlign: "center" }}>
          <Box component="span" sx={{ display: "block", fontSize: rem(40), fontWeight: 700, lineHeight: rem(44) }}>
            {shown.name}
          </Box>
          <Box component="span" sx={{ display: "block", fontSize: rem(13), fontWeight: 400, lineHeight: rem(18), color: t.ink2 }}>
            {root} {typeName.toLowerCase()}
          </Box>
        </Box>
        <ChordDiagram
          chord={shown}
          stringNames={openStrings(settings.chordInstrument).map((midi) => noteName(midi))}
        />
      </Card>

      <ActionButton variant="filled" icon="speaker" onClick={() => void play()}>
        Play chord
      </ActionButton>
    </Page>
  );
}
