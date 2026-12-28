import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

interface PageProps {
  title: string;
  children: ReactNode;
}

/** A screen: its title, and its content filling the room above the navigation. */
export function Page({ title, children }: PageProps) {
  return (
    <>
      <Box component="header" sx={{ padding: "calc(16px + env(safe-area-inset-top)) 20px 4px" }}>
        <Typography component="h1" variant="h5">
          {title}
        </Typography>
      </Box>
      <Box
        component="main"
        sx={{ flex: 1, display: "flex", flexDirection: "column", gap: 2, padding: "8px 20px 20px" }}
      >
        {children}
      </Box>
    </>
  );
}
