import Box from "@mui/material/Box";
import { Outlet } from "react-router";

import { BottomNav } from "./bottom-nav";

/** What every screen shares: the column it sits in and the navigation. */
export function Shell() {
  return (
    <Box
      sx={{
        minHeight: "100svh",
        display: "flex",
        flexDirection: "column",
        // A phone layout: on a wider screen it stays a column in the middle.
        maxWidth: 480,
        marginX: "auto",
      }}
    >
      <Outlet />
      <BottomNav />
    </Box>
  );
}
