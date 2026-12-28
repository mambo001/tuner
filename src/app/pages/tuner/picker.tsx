import { useId } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Drawer from "@mui/material/Drawer";

import { noteName } from "../../../lib/notes.ts";
import { INSTRUMENTS, type Instrument, type InstrumentId, type Tuning } from "../../../lib/tunings.ts";
import { Icon } from "../../shell/icons";
import { rem, useTokens } from "../../theme";
import { Choices, IconButton, focusRing } from "../../ui";

/** The notes of a tuning, string by string: "E A D G B E". */
export const spell = (tuning: Tuning) =>
  tuning.strings.map((midi) => noteName(midi, tuning.spelling)).join(" ");

interface PickerButtonProps {
  instrument: Instrument;
  tuning: Tuning | undefined;
  onClick: () => void;
}

/** Says which instrument and tuning are set, and opens the sheet to change them. */
export function PickerButton({ instrument, tuning, onClick }: PickerButtonProps) {
  const t = useTokens();
  return (
    <ButtonBase
      aria-label={`Instrument and tuning: ${instrument.name}${tuning ? `, ${tuning.name}` : ""}`}
      aria-haspopup="dialog"
      onClick={onClick}
      sx={{
        width: "100%",
        minHeight: 64,
        boxSizing: "border-box",
        padding: "0 12px 0 16px",
        justifyContent: "space-between",
        gap: "12px",
        borderRadius: "16px",
        bgcolor: t.surface,
        border: `1px solid ${t.cardLine}`,
        color: t.ink,
        fontFamily: "inherit",
        textAlign: "left",
        ...focusRing(t.primary),
      }}
    >
      <Box sx={{ display: "flex", flexDirection: "column" }}>
        <Box component="span" sx={{ fontSize: rem(16), fontWeight: 500, lineHeight: rem(22) }}>
          {instrument.name}
        </Box>
        <Box component="span" sx={{ fontSize: rem(13), lineHeight: rem(18), color: t.ink2 }}>
          {tuning ? `${tuning.name} tuning, ${spell(tuning)}` : "Any note, on any instrument"}
        </Box>
      </Box>
      <Box component="span" sx={{ display: "flex", color: t.ink2 }}>
        <Icon name="chevronDown" />
      </Box>
    </ButtonBase>
  );
}

interface PickerSheetProps {
  open: boolean;
  instrument: Instrument;
  tuning: Tuning | undefined;
  onInstrument: (id: InstrumentId) => void;
  onTuning: (id: string) => void;
  onClose: () => void;
}

/** A sheet from the bottom of the screen to choose the instrument and its tuning. */
export function PickerSheet({ open, instrument, tuning, onInstrument, onTuning, onClose }: PickerSheetProps) {
  const t = useTokens();
  const titleId = useId();
  const tuningId = useId();

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{
        backdrop: { sx: { bgcolor: t.scrim } },
        paper: {
          role: "dialog",
          "aria-modal": true,
          "aria-labelledby": titleId,
          sx: {
            maxWidth: 480,
            marginX: "auto",
            boxSizing: "border-box",
            padding: "8px 16px calc(24px + env(safe-area-inset-bottom))",
            borderRadius: "24px 24px 0 0",
            bgcolor: t.surface,
            backgroundImage: "none",
            boxShadow: t.sheetShadow,
            color: t.ink,
            display: "flex",
            flexDirection: "column",
          },
        },
      }}
    >
      <Box aria-hidden="true" sx={{ alignSelf: "center", width: 36, height: 4, borderRadius: "2px", bgcolor: t.field }} />
      <Box sx={{ height: 56, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Box component="h2" id={titleId} sx={{ margin: 0, fontSize: rem(20), lineHeight: rem(26), fontWeight: 500 }}>
          Instrument and tuning
        </Box>
        <Box sx={{ marginRight: "-8px" }}>
          <IconButton variant="bare" label="Close" icon="close" onClick={onClose} />
        </Box>
      </Box>

      <Choices
        label="Instrument"
        value={instrument.id}
        choices={INSTRUMENTS.map((choice) => ({ value: choice.id, label: choice.name }))}
        onChange={onInstrument}
      />

      {instrument.tunings.length === 0 ? (
        <Box component="p" sx={{ margin: "20px 4px 0", fontSize: rem(14), lineHeight: rem(20), color: t.ink2 }}>
          Chromatic follows any note: a bass, a violin, or your own voice.
        </Box>
      ) : (
        <>
          <Box component="h3" id={tuningId} sx={{ margin: "20px 0 8px", fontSize: rem(13), lineHeight: rem(18), fontWeight: 500, color: t.ink2 }}>
            Tuning
          </Box>
          <Box
            role="radiogroup"
            aria-labelledby={tuningId}
            sx={{ border: `1px solid ${t.cardLine}`, borderRadius: "16px", overflow: "hidden", bgcolor: t.surface }}
          >
            {instrument.tunings.map((choice, index) => {
              const chosen = choice.id === tuning?.id;
              return (
                <ButtonBase
                  key={choice.id}
                  role="radio"
                  aria-checked={chosen}
                  aria-label={choice.name}
                  onClick={() => {
                    onTuning(choice.id);
                    onClose();
                  }}
                  sx={{
                    width: "100%",
                    minHeight: 56,
                    boxSizing: "border-box",
                    padding: "8px 16px",
                    justifyContent: "space-between",
                    gap: "12px",
                    borderTop: index === 0 ? 0 : `1px solid ${t.line}`,
                    color: t.ink,
                    fontFamily: "inherit",
                    textAlign: "left",
                    "&.Mui-focusVisible": { outline: `2px solid ${t.primary}`, outlineOffset: -2 },
                  }}
                >
                  <Box sx={{ display: "flex", flexDirection: "column" }}>
                    <Box component="span" sx={{ fontSize: rem(16), fontWeight: 500, lineHeight: rem(22) }}>
                      {choice.name}
                    </Box>
                    <Box component="span" sx={{ fontSize: rem(13), lineHeight: rem(18), color: t.ink2 }}>
                      {spell(choice)}
                    </Box>
                  </Box>
                  <Box
                    component="span"
                    aria-hidden="true"
                    sx={{
                      flex: "none",
                      width: 24,
                      height: 24,
                      boxSizing: "border-box",
                      borderRadius: "12px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: chosen ? 0 : `2px solid ${t.field}`,
                      bgcolor: chosen ? t.primary : "transparent",
                      color: t.onPrimary,
                    }}
                  >
                    {chosen && <Icon name="check" size={16} strokeWidth={3} />}
                  </Box>
                </ButtonBase>
              );
            })}
          </Box>
        </>
      )}

    </Drawer>
  );
}
