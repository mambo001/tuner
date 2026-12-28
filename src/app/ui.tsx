import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import type { SxProps, Theme } from "@mui/material/styles";

import { Icon, type IconName } from "./shell/icons";
import { rem, useTokens } from "./theme";

/** How keyboard focus shows on the app's own buttons. */
export const focusRing = (color: string) => ({
  "&.Mui-focusVisible": { outline: `2px solid ${color}`, outlineOffset: 2 },
});

interface CardProps {
  children: ReactNode;
  sx?: SxProps<Theme>;
  /** Names the card for a screen reader, which then lists it as a region. */
  label?: string;
}

/** A panel that holds one block of content. */
export function Card({ children, sx, label }: CardProps) {
  const t = useTokens();
  return (
    <Box
      component="section"
      aria-label={label}
      sx={[
        {
          boxSizing: "border-box",
          padding: "16px",
          bgcolor: t.surface,
          border: `1px solid ${t.cardLine}`,
          borderRadius: "16px",
          display: "flex",
          flexDirection: "column",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  );
}

interface ActionButtonProps {
  /**
   * filled for the step the screen is asking for, outlined otherwise, and
   * ink for ending what a filled button began.
   */
  variant: "filled" | "outlined" | "ink";
  onClick: () => void;
  icon?: IconName;
  disabled?: boolean;
  children: ReactNode;
  sx?: SxProps<Theme>;
}

/** A full-width button. */
export function ActionButton({ variant, onClick, icon, disabled, children, sx }: ActionButtonProps) {
  const t = useTokens();
  const filled = variant !== "outlined";
  const fill = variant === "filled" ? t.primary : variant === "ink" ? t.ink : t.surface;
  const text = variant === "filled" ? t.onPrimary : variant === "ink" ? t.ground : t.primary;

  return (
    <ButtonBase
      onClick={onClick}
      disabled={disabled}
      sx={[
        {
          width: "100%",
          height: filled ? 52 : 48,
          flex: "none",
          gap: "8px",
          borderRadius: "12px",
          boxSizing: "border-box",
          border: filled ? 0 : `1px solid ${t.field}`,
          bgcolor: fill,
          color: text,
          fontFamily: "inherit",
          fontSize: rem(filled ? 16 : 15),
          fontWeight: 500,
          "&.Mui-disabled": { opacity: 0.45 },
          ...focusRing(t.primary),
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {icon && <Icon name={icon} size={20} />}
      <span>{children}</span>
    </ButtonBase>
  );
}

interface IconButtonProps {
  label: string;
  icon: IconName;
  onClick: () => void;
  disabled?: boolean;
  /** outlined like a secondary button, or bare where it only dismisses. */
  variant?: "outlined" | "bare";
}

/** A small square button that is only an icon; `label` says what it does. */
export function IconButton({ label, icon, onClick, disabled, variant = "outlined" }: IconButtonProps) {
  const t = useTokens();
  const bare = variant === "bare";
  return (
    <ButtonBase
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      sx={{
        flex: "none",
        width: bare ? 44 : 48,
        height: bare ? 44 : 48,
        borderRadius: bare ? "22px" : "12px",
        boxSizing: "border-box",
        border: bare ? 0 : `1px solid ${t.field}`,
        bgcolor: bare ? "transparent" : t.surface,
        color: bare ? t.ink2 : t.primary,
        "&.Mui-disabled": { opacity: 0.4 },
        ...focusRing(t.primary),
      }}
    >
      <Icon name={icon} />
    </ButtonBase>
  );
}

interface Choice<T extends string> {
  value: T;
  label: ReactNode;
  /** What a screen reader says, where the label is too short to tell. */
  spoken?: string;
}

interface ChoicesProps<T extends string> {
  /** What is being chosen, for a screen reader. */
  label?: string;
  labelledBy?: string;
  value: T;
  choices: readonly Choice<T>[];
  onChange: (value: T) => void;
  /** How many sit side by side; all of them in one row when left out. */
  columns?: number;
}

/** A row of choices set into a trough, the chosen one raised. */
export function Choices<T extends string>({ label, labelledBy, value, choices, onChange, columns }: ChoicesProps<T>) {
  const t = useTokens();
  return (
    <Box
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
      sx={{
        padding: "4px",
        borderRadius: "14px",
        bgcolor: t.trough,
        display: "grid",
        gridTemplateColumns: `repeat(${columns ?? choices.length}, minmax(0, 1fr))`,
        gap: "4px",
      }}
    >
      {choices.map((choice) => {
        const chosen = choice.value === value;
        return (
          <ButtonBase
            key={choice.value}
            aria-pressed={chosen}
            aria-label={choice.spoken}
            onClick={() => onChange(choice.value)}
            sx={{
              height: 44,
              borderRadius: "10px",
              bgcolor: chosen ? t.thumb : "transparent",
              boxShadow: chosen ? t.thumbShadow : "none",
              color: chosen ? t.primary : t.ink,
              fontFamily: "inherit",
              fontSize: rem(15),
              fontWeight: chosen ? 700 : 500,
              ...focusRing(t.primary),
            }}
          >
            {choice.label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

interface SwitchRowProps {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

/** A label with an on-off switch after it; the whole of it can be tapped. */
export function SwitchRow({ label, checked, disabled, onChange }: SwitchRowProps) {
  const t = useTokens();
  return (
    <ButtonBase
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      sx={{
        minHeight: 44,
        gap: "10px",
        justifyContent: "space-between",
        borderRadius: "8px",
        color: t.ink,
        fontFamily: "inherit",
        fontSize: rem(14),
        textAlign: "left",
        "&.Mui-disabled": { opacity: 0.5 },
        ...focusRing(t.primary),
      }}
    >
      <span>{label}</span>
      <Box
        aria-hidden="true"
        sx={{
          flex: "none",
          width: 44,
          height: 26,
          boxSizing: "border-box",
          padding: "3px",
          borderRadius: "13px",
          bgcolor: checked ? t.primary : t.field,
          display: "flex",
          justifyContent: checked ? "flex-end" : "flex-start",
        }}
      >
        <Box sx={{ width: 20, height: 20, borderRadius: "10px", bgcolor: checked ? t.onPrimary : t.surface }} />
      </Box>
    </ButtonBase>
  );
}
