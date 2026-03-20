import { cn } from "@/lib/utils";
import { motion } from "motion/react";

const CHIP_AMOUNTS = [10, 25, 50, 100, 200];

interface ChipConfig {
  bg: string;
  border: string;
  text: string;
  shadow: string;
  inner: string;
}

const chipStyles: Record<number, ChipConfig> = {
  10: {
    bg: "bg-gradient-to-b from-slate-400 to-slate-600",
    border: "border-slate-300",
    text: "text-white",
    shadow: "0 4px 8px oklch(0 0 0 / 0.5)",
    inner: "border-slate-400/40",
  },
  25: {
    bg: "bg-gradient-to-b from-emerald-400 to-emerald-700",
    border: "border-emerald-300",
    text: "text-white",
    shadow: "0 4px 8px oklch(0.65 0.18 150 / 0.5)",
    inner: "border-emerald-300/40",
  },
  50: {
    bg: "bg-gradient-to-b from-sky-400 to-sky-700",
    border: "border-sky-300",
    text: "text-white",
    shadow: "0 4px 8px oklch(0.60 0.15 230 / 0.5)",
    inner: "border-sky-300/40",
  },
  100: {
    bg: "bg-gradient-to-b from-rose-400 to-rose-700",
    border: "border-rose-300",
    text: "text-white",
    shadow: "0 4px 8px oklch(0.62 0.22 25 / 0.5)",
    inner: "border-rose-300/40",
  },
  200: {
    bg: "bg-gradient-to-b from-amber-400 to-amber-600",
    border: "border-amber-300",
    text: "text-amber-900",
    shadow: "0 4px 8px oklch(0.78 0.155 72 / 0.5)",
    inner: "border-amber-300/40",
  },
};

interface ChipSelectorProps {
  selected: number;
  onSelect: (amount: number) => void;
  disabled?: boolean;
}

export function ChipSelector({
  selected,
  onSelect,
  disabled,
}: ChipSelectorProps) {
  return (
    <div className="flex items-center gap-3 justify-center flex-wrap">
      {CHIP_AMOUNTS.map((amount, i) => {
        const style = chipStyles[amount];
        const isSelected = selected === amount;
        return (
          <motion.button
            key={amount}
            className={cn(
              "chip relative flex items-center justify-center",
              "w-14 h-14 text-sm font-mono font-bold",
              style.bg,
              `border-4 ${style.border}`,
              style.text,
              isSelected &&
                "ring-2 ring-white ring-offset-2 ring-offset-transparent",
              disabled && "opacity-50 cursor-not-allowed",
            )}
            style={{
              boxShadow: isSelected
                ? `${style.shadow}, 0 0 0 4px white`
                : style.shadow,
            }}
            onClick={() => !disabled && onSelect(amount)}
            whileHover={!disabled ? { y: -4, scale: 1.08 } : {}}
            whileTap={!disabled ? { y: 0, scale: 0.95 } : {}}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.05, type: "spring", stiffness: 300 }}
            aria-label={`Select ${amount} credits`}
            aria-pressed={isSelected}
          >
            {/* Dashed inner ring */}
            <span
              className={cn(
                "absolute inset-2 rounded-full border-2 border-dashed opacity-60",
                style.inner,
              )}
            />
            <span className="relative z-10">{amount}</span>
            {isSelected && (
              <motion.span
                className="absolute -top-1 -right-1 bg-white text-black text-[8px] font-black rounded-full w-4 h-4 flex items-center justify-center"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
              >
                ✓
              </motion.span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
