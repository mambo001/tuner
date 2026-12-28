import { HashRouter, Navigate, Route, Routes } from "react-router";
import { ErrorBoundary } from "react-error-boundary";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";

import { Chords } from "./pages/chords";
import { Metronome } from "./pages/metronome";
import { Settings } from "./pages/settings";
import { Tuner } from "./pages/tuner";
import { SettingsProvider } from "./settings-context";
import { Shell } from "./shell";
import { BrowserColour } from "./shell/browser-colour";
import { CrashScreen } from "./shell/crash-screen";
import { appTheme } from "./theme";

export function App() {
  return (
    // noSsr: the chosen scheme is known on the first render, so the app never
    // flashes the other one.
    <ThemeProvider
      theme={appTheme}
      defaultMode="system"
      // Named here because index.html reads the same key before the app loads.
      modeStorageKey="mui-mode"
      noSsr
    >
      <CssBaseline enableColorScheme />
      <BrowserColour />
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
