import type { ReactNode } from "react";
import Box from "@mui/material/Box";

import { rem } from "../theme";

interface PageProps {
  title: string;
  /** Something small next to the title, at the far side. */
  action?: ReactNode;
  children: ReactNode;
}

/** A screen: its title, and its content filling the room above the navigation. */
export function Page({ title, action, children }: PageProps) {
  return (
    <>
      <Box
        component="header"
        sx={{
          minHeight: 44,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          padding: "calc(16px + env(safe-area-inset-top)) 16px 0",
        }}
      >
        <Box component="h1" sx={{ margin: 0, fontSize: rem(28), lineHeight: rem(34), fontWeight: 700 }}>
          {title}
        </Box>
        {action}
      </Box>
      <Box
        component="main"
        sx={{ flex: 1, display: "flex", flexDirection: "column", gap: "12px", padding: "12px 16px 16px" }}
      >
        {children}
      </Box>
    </>
  );
}
