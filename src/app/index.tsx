import { HashRouter, Navigate, Route, Routes } from "react-router";
import { ErrorBoundary } from "react-error-boundary";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider, createTheme } from "@mui/material/styles";

import { Chords } from "./pages/chords";
import { Metronome } from "./pages/metronome";
import { Settings } from "./pages/settings";
import { Tuner } from "./pages/tuner";
import { SettingsProvider } from "./settings-context";
import { Shell } from "./shell";
import { CrashScreen } from "./shell/crash-screen";

// The plain look, until the design is in.
const theme = createTheme({ colorSchemes: { dark: true } });

export function App() {
  return (
    <ThemeProvider theme={theme} defaultMode="system" noSsr>
      <CssBaseline enableColorScheme />
      <ErrorBoundary FallbackComponent={CrashScreen}>
        <SettingsProvider>
          <HashRouter>
            <Routes>
              <Route element={<Shell />}>
                <Route index element={<Tuner />} />
                <Route path="metronome" element={<Metronome />} />
                <Route path="chords" element={<Chords />} />
                <Route path="settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </HashRouter>
        </SettingsProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
