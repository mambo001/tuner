import Box from "@mui/material/Box";
import { NavLink } from "react-router";

const TABS: readonly { label: string; to: string }[] = [
  { label: "Tuner", to: "/" },
  { label: "Metronome", to: "/metronome" },
  { label: "Chords", to: "/chords" },
  { label: "Settings", to: "/settings" },
];

export function BottomNav() {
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
        bgcolor: "background.paper",
        borderTop: 1,
        borderColor: "divider",
        padding: "4px 8px calc(8px + env(safe-area-inset-bottom))",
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
            minHeight: 48,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textDecoration: "none",
            fontSize: 14,
            color: "text.secondary",
            "&.active": { color: "primary.main", fontWeight: 700 },
          }}
        >
          {tab.label}
        </Box>
      ))}
    </Box>
  );
}
