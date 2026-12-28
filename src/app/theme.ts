import { createTheme, useTheme } from "@mui/material/styles";

/** The colours of one scheme. Screens take them from useTokens(). */
export interface Tokens {
  /** The page behind everything. */
  ground: string;
  /** Cards, sheets and the navigation bar. */
  surface: string;
  /** The outline of a card; the card's own colour where that sets it apart. */
  cardLine: string;
  /** Main text. */
  ink: string;
  /** Labels and other secondary text. */
  ink2: string;
  /** Hairlines between rows and around the navigation bar. */
  line: string;
  /** Borders of outlined buttons, and the ticks of a scale. */
  field: string;
  /** The one accent: in tune, the main action, what is selected. */
  primary: string;
  /** Text on the accent. */
  onPrimary: string;
  /** A light wash of the accent: the in-tune zone, a pill, what is selected. */
  tint: string;
  /** What a row of choices is set into. */
  trough: string;
  /** The raised choice in a row of choices. */
  thumb: string;
  thumbShadow: string;
  /** The marker on the scale while a string is off. */
  marker: string;
  /** What is wrong and needs doing something about. */
  danger: string;
  /** A light wash of that, behind its sign. */
  dangerTint: string;
  /** What dims the screen under a sheet. */
  scrim: string;
  sheetShadow: string;
}

const light: Tokens = {
  ground: "#FFFFFF",
  surface: "#FFFFFF",
  // Cards are as white as the page, so a hairline has to mark them.
  cardLine: "#E8E6E0",
  ink: "#1D1C1A",
  ink2: "#5B5A55",
  line: "#E8E6E0",
  field: "#8A8880",
  primary: "#006A71",
  onPrimary: "#FFFFFF",
  tint: "#E0EDEE",
  trough: "#E0EDEE",
  thumb: "#FFFFFF",
  thumbShadow: "0 1px 3px rgba(18, 22, 22, 0.22)",
  marker: "#1D1C1A",
  danger: "#B3403F",
  dangerTint: "#F6E8E8",
  scrim: "rgba(18, 22, 22, 0.52)",
  sheetShadow: "0 -8px 32px rgba(18, 22, 22, 0.18)",
};

const dark: Tokens = {
  ground: "#0C1313",
  surface: "#172222",
  cardLine: "#172222",
  ink: "#E7EDEB",
  ink2: "#A3B1AE",
  line: "#2A3B39",
  field: "#73827F",
  primary: "#9EC8B9",
  onPrimary: "#08211E",
  tint: "#2D3D3A",
  trough: "#0C1313",
  thumb: "#2D3D3A",
  thumbShadow: "0 1px 3px rgba(0, 0, 0, 0.5)",
  marker: "#E7EDEB",
  danger: "#F0A3A4",
  dangerTint: "#3A2526",
  scrim: "rgba(0, 0, 0, 0.62)",
  sheetShadow: "0 -8px 32px rgba(0, 0, 0, 0.5)",
};

export const TOKENS = { light, dark } as const;

/** The colours of the scheme that is showing now. */
export function useTokens(): Tokens {
  return TOKENS[useTheme().palette.mode];
}

/** A size in pixels as rem, so that text follows the reader's font size. */
export const rem = (px: number) => `${px / 16}rem`;

// What the library's own parts (ripples, the slider, the sheet and its scrim)
// pick their colours from.
const paletteFor = (tokens: Tokens) => ({
  primary: { main: tokens.primary, contrastText: tokens.onPrimary },
  error: { main: tokens.danger },
  background: { default: tokens.ground, paper: tokens.surface },
  text: { primary: tokens.ink, secondary: tokens.ink2 },
  divider: tokens.line,
});

export const appTheme = createTheme({
  colorSchemes: {
    light: { palette: paletteFor(light) },
    dark: { palette: paletteFor(dark) },
  },
  typography: {
    fontFamily: "Roboto, 'Helvetica Neue', Arial, sans-serif",
    button: { textTransform: "none" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: (theme) => ({
        "a, button, input, select": { WebkitTapHighlightColor: "transparent" },
        // Keyboard focus is shown the same way everywhere.
        "a:focus-visible, button:focus-visible, input:focus-visible": {
          outline: `2px solid ${theme.palette.primary.main}`,
          outlineOffset: 2,
        },
      }),
    },
  },
});
