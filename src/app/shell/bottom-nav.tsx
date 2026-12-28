import Box from "@mui/material/Box";
import { NavLink } from "react-router";

import { rem, useTokens } from "../theme";
import { Icon, type IconName } from "./icons";

const TABS: readonly { label: string; to: string; icon: IconName }[] = [
  { label: "Tuner", to: "/", icon: "tuner" },
  { label: "Metronome", to: "/metronome", icon: "metronome" },
  { label: "Chords", to: "/chords", icon: "chords" },
  { label: "Settings", to: "/settings", icon: "settings" },
];

export function BottomNav() {
  const t = useTokens();

  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        // Stays at the bottom of the screen while a long page scrolls, and
        // takes up room of its own, so nothing ends up underneath it.
        position: "sticky",
        bottom: 0,
        zIndex: 2,
        display: "flex",
        bgcolor: t.surface,
        borderTop: `1px solid ${t.line}`,
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      {TABS.map((tab) => (
        <Box
          key={tab.to}
          component={NavLink}
          to={tab.to}
          end={tab.to === "/"}
          sx={{
            flex: 1,
            height: 64,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "4px",
            textDecoration: "none",
            fontSize: rem(12),
            fontWeight: 500,
            color: t.ink2,
            "&.active": { color: t.primary },
            "&:focus-visible": { outlineOffset: -4, borderRadius: "12px" },
          }}
        >
          <Icon name={tab.icon} />
          <span>{tab.label}</span>
        </Box>
      ))}
    </Box>
  );
}
