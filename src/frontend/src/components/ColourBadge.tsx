import { cn } from "@/lib/utils";
import { motion } from "motion/react";

type GameColour = "Red" | "Green" | "Violet";
type GameSize = "Big" | "Small";

interface ColourBadgeProps {
  colour: GameColour;
  className?: string;
  size?: "sm" | "md" | "lg";
  animated?: boolean;
}

interface SizeBadgeProps {
  size: GameSize;
  className?: string;
  badgeSize?: "sm" | "md" | "lg";
  animated?: boolean;
}

const colourConfig: Record<
  GameColour,
  {
    bg: string;
    text: string;
    glow: string;
    dot: string;
    label: string;
    border: string;
  }
> = {
  Red: {
    bg: "bg-game-red/20 border-game-red/60",
    text: "text-game-red",
    glow: "glow-red",
    dot: "bg-game-red",
    label: "RED",
    border: "border-game-red",
  },
  Green: {
    bg: "bg-game-green/20 border-game-green/60",
    text: "text-game-green",
    glow: "glow-green",
    dot: "bg-game-green",
    label: "GREEN",
    border: "border-game-green",
  },
  Violet: {
    bg: "bg-game-violet/20 border-game-violet/60",
    text: "text-game-violet",
    glow: "glow-violet",
    dot: "bg-game-violet",
    label: "VIOLET",
    border: "border-game-violet",
  },
};

const sizeMap = {
  sm: "text-xs px-2 py-0.5",
  md: "text-sm px-3 py-1",
  lg: "text-base px-4 py-1.5",
};

export function ColourBadge({
  colour,
  className,
  size = "md",
  animated = false,
}: ColourBadgeProps) {
  const cfg = colourConfig[colour];
  return (
    <motion.span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-mono font-bold uppercase tracking-widest",
        cfg.bg,
        cfg.text,
        sizeMap[size],
        animated && cfg.glow,
        className,
      )}
      initial={animated ? { scale: 0.5, opacity: 0 } : false}
      animate={animated ? { scale: 1, opacity: 1 } : false}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      <span
        className={cn(
          "rounded-full",
          cfg.dot,
          size === "sm" ? "h-2 w-2" : "h-2.5 w-2.5",
        )}
      />
      {cfg.label}
    </motion.span>
  );
}

export function SizeBadge({
  size,
  className,
  badgeSize = "md",
  animated = false,
}: SizeBadgeProps) {
  const isSmall = size === "Small";
  return (
    <motion.span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-mono font-bold uppercase tracking-widest",
        isSmall
          ? "bg-sky-400/20 border-sky-400/60 text-sky-300"
          : "bg-amber-400/20 border-amber-400/60 text-amber-300",
        sizeMap[badgeSize],
        className,
      )}
      initial={animated ? { scale: 0.5, opacity: 0 } : false}
      animate={animated ? { scale: 1, opacity: 1 } : false}
      transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
    >
      {isSmall ? "▼" : "▲"} {size.toUpperCase()}
    </motion.span>
  );
}

export { colourConfig };
export type { GameColour, GameSize };
