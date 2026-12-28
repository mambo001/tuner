import Box from "@mui/material/Box";
import type { FallbackProps } from "react-error-boundary";

import { rem, useTokens } from "../theme";
import { ActionButton } from "../ui";

/**
 * What is shown in place of the app when a screen fails to draw. It leans on
 * nothing but the theme, since whatever else there is may be what failed.
 */
export function CrashScreen({ error }: FallbackProps) {
  const t = useTokens();
  const detail = error instanceof Error ? error.message : String(error);

  return (
    <Box
      role="alert"
      sx={{
        minHeight: "100svh",
        maxWidth: 480,
        marginX: "auto",
        boxSizing: "border-box",
        padding: "24px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: "12px",
        color: t.ink,
      }}
    >
      <Box component="h1" sx={{ margin: 0, fontSize: rem(22), lineHeight: rem(28), fontWeight: 700 }}>
        Something went wrong
      </Box>
      <Box component="p" sx={{ margin: "0 0 8px", fontSize: rem(14), lineHeight: rem(20), color: t.ink2 }}>
        {detail}
      </Box>
      <ActionButton variant="filled" onClick={() => window.location.reload()}>
        Reload
      </ActionButton>
    </Box>
  );
}
