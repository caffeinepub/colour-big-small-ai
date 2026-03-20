import { motion } from "motion/react";

interface DiceFaceProps {
  value: number;
  isRolling: boolean;
  delay?: number;
}

const DOT_POSITIONS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [25, 25],
    [75, 75],
  ],
  3: [
    [25, 25],
    [50, 50],
    [75, 75],
  ],
  4: [
    [25, 25],
    [75, 25],
    [25, 75],
    [75, 75],
  ],
  5: [
    [25, 25],
    [75, 25],
    [50, 50],
    [25, 75],
    [75, 75],
  ],
  6: [
    [25, 22],
    [75, 22],
    [25, 50],
    [75, 50],
    [25, 78],
    [75, 78],
  ],
};

export function DiceFace({ value, isRolling, delay = 0 }: DiceFaceProps) {
  const displayValue = isRolling ? Math.ceil(Math.random() * 6) : value;
  const dots =
    DOT_POSITIONS[Math.max(1, Math.min(6, displayValue))] || DOT_POSITIONS[1];
  const dotSize = 14;

  return (
    <motion.div
      className="dice-face relative"
      style={{ width: 90, height: 90 }}
      animate={
        isRolling
          ? {
              rotateX: [0, 360, 720, 1080],
              rotateY: [0, 180, 360, 540],
              scale: [1, 0.8, 1.1, 1],
            }
          : {
              rotateX: 0,
              rotateY: 0,
              scale: 1,
            }
      }
      transition={
        isRolling
          ? { duration: 1.2, ease: "easeInOut", delay }
          : { duration: 0.4, ease: "backOut", delay }
      }
    >
      <svg
        width={90}
        height={90}
        viewBox="0 0 90 90"
        role="img"
        aria-label={`Die showing ${displayValue}`}
      >
        <title>{`Die showing ${displayValue}`}</title>
        {/* Die body */}
        <rect
          x="2"
          y="2"
          width="86"
          height="86"
          rx="16"
          fill="url(#diceGrad)"
          stroke="url(#diceBorder)"
          strokeWidth="2"
        />
        {/* Highlight */}
        <rect
          x="10"
          y="8"
          width="30"
          height="14"
          rx="6"
          fill="white"
          opacity="0.25"
        />
        {/* Dots */}
        {dots.map(([cx, cy], dotIdx) => (
          <circle
            key={`dot-${dotIdx}-${cx}-${cy}`}
            cx={(cx / 100) * 90}
            cy={(cy / 100) * 90}
            r={dotSize / 2}
            fill="oklch(0.18 0.02 30)"
          />
        ))}
        <defs>
          <linearGradient id="diceGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.96 0.005 90)" />
            <stop offset="50%" stopColor="oklch(0.90 0.01 90)" />
            <stop offset="100%" stopColor="oklch(0.82 0.015 90)" />
          </linearGradient>
          <linearGradient id="diceBorder" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(1 0 0 / 0.6)" />
            <stop offset="100%" stopColor="oklch(0.5 0 0 / 0.4)" />
          </linearGradient>
        </defs>
      </svg>
    </motion.div>
  );
}
