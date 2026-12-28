import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import type { FallbackProps } from "react-error-boundary";

/** What is shown in place of the app when a screen fails to draw. */
export function CrashScreen({ error }: FallbackProps) {
  const detail = error instanceof Error ? error.message : String(error);

  return (
    <Box
      role="alert"
      sx={{
        minHeight: "100svh",
        maxWidth: 480,
        marginX: "auto",
        padding: 3,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 1.5,
      }}
    >
      <Typography component="h1" variant="h5">
        Something went wrong
      </Typography>
      <Typography color="text.secondary">{detail}</Typography>
      <Button variant="contained" onClick={() => window.location.reload()}>
        Reload
      </Button>
    </Box>
  );
}
