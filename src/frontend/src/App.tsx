import type { Prediction, Result } from "@/backend.d";
import { ChipSelector } from "@/components/ChipSelector";
import { ColourBadge, SizeBadge, colourConfig } from "@/components/ColourBadge";
import type { GameColour, GameSize } from "@/components/ColourBadge";
import { DiceFace } from "@/components/DiceFace";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  useAIPrediction,
  useBalance,
  useHistory,
  usePlaceBet,
  useResetBalance,
  useRollAndSettle,
} from "@/hooks/useQueries";
import {
  Brain,
  History,
  Loader2,
  RefreshCw,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

// ─── Roll Result overlay types ───
interface RollResult {
  dice: number[];
  colour: GameColour;
  size: GameSize;
  winnings: bigint;
}

// ─── Colour button config ───
const colourButtons: {
  label: GameColour;
  bg: string;
  border: string;
  activeBg: string;
  glow: string;
}[] = [
  {
    label: "Red",
    bg: "bg-game-red/10 hover:bg-game-red/25 text-game-red border-game-red/30",
    border: "border-game-red/60",
    activeBg: "bg-game-red/30 border-game-red text-game-red",
    glow: "glow-red",
  },
  {
    label: "Green",
    bg: "bg-game-green/10 hover:bg-game-green/25 text-game-green border-game-green/30",
    border: "border-game-green/60",
    activeBg: "bg-game-green/30 border-game-green text-game-green",
    glow: "glow-green",
  },
  {
    label: "Violet",
    bg: "bg-game-violet/10 hover:bg-game-violet/25 text-game-violet border-game-violet/30",
    border: "border-game-violet/60",
    activeBg: "bg-game-violet/30 border-game-violet text-game-violet",
    glow: "glow-violet",
  },
];

const sizeButtons: {
  label: GameSize;
  bg: string;
  activeBg: string;
  icon: string;
}[] = [
  {
    label: "Big",
    bg: "bg-amber-400/10 hover:bg-amber-400/25 text-amber-300 border-amber-400/30",
    activeBg: "bg-amber-400/30 border-amber-400 text-amber-200",
    icon: "▲",
  },
  {
    label: "Small",
    bg: "bg-sky-400/10 hover:bg-sky-400/25 text-sky-300 border-sky-400/30",
    activeBg: "bg-sky-400/30 border-sky-400 text-sky-200",
    icon: "▼",
  },
];

export default function App() {
  const [selectedColour, setSelectedColour] = useState<GameColour | null>(null);
  const [selectedSize, setSelectedSize] = useState<GameSize | null>(null);
  const [colourAmount, setColourAmount] = useState<number>(25);
  const [sizeAmount, setSizeAmount] = useState<number>(25);
  const [isRolling, setIsRolling] = useState(false);
  const [diceValues, setDiceValues] = useState<number[]>([1, 2, 3]);
  const [rollResult, setRollResult] = useState<RollResult | null>(null);
  const [aiPrediction, setAiPrediction] = useState<Prediction | null>(null);
  const [showWinBurst, setShowWinBurst] = useState(false);

  const { data: balance, isLoading: balanceLoading } = useBalance();
  const { data: history, isLoading: historyLoading } = useHistory(20n);
  const { mutateAsync: getAIPrediction, isPending: aiLoading } =
    useAIPrediction();
  const { mutateAsync: placeBet } = usePlaceBet();
  const { mutateAsync: rollAndSettle } = useRollAndSettle();
  const { mutateAsync: resetBalance, isPending: resetting } = useResetBalance();

  const handleGetAIPrediction = useCallback(async () => {
    try {
      const pred = await getAIPrediction();
      setAiPrediction(pred);
      toast.success("AI Prediction ready!", {
        description: `${pred.colour} / ${pred.size}`,
      });
    } catch {
      toast.error("Failed to get AI prediction");
    }
  }, [getAIPrediction]);

  const handleRoll = useCallback(async () => {
    if (!selectedColour && !selectedSize) {
      toast.error("Place a bet first!", {
        description: "Select at least one colour or size.",
      });
      return;
    }

    setIsRolling(true);
    setRollResult(null);

    try {
      // Place bet first
      const betColour = selectedColour ?? "Red";
      const betSize = selectedSize ?? "Big";
      const cAmount = selectedColour ? BigInt(colourAmount) : 0n;
      const sAmount = selectedSize ? BigInt(sizeAmount) : 0n;

      await placeBet({
        colourBet: betColour,
        colourAmount: cAmount,
        sizeBet: betSize,
        sizeAmount: sAmount,
      });

      // Roll
      const result = await rollAndSettle();
      const diceNums = result.dice.map((d) => Number(d));
      setDiceValues(diceNums);

      // Brief rolling animation then reveal
      await new Promise((res) => setTimeout(res, 1400));

      const rr: RollResult = {
        dice: diceNums,
        colour: result.colour as GameColour,
        size: result.size as GameSize,
        winnings: result.winnings,
      };
      setRollResult(rr);
      setIsRolling(false);

      const won = result.winnings > 0n;
      if (won) {
        setShowWinBurst(true);
        setTimeout(() => setShowWinBurst(false), 3000);
        toast.success(`🎉 You won ${result.winnings} credits!`, {
          description: `${result.colour} · ${result.size}`,
          duration: 5000,
        });
      } else {
        toast.error("No win this round", {
          description: `Result: ${result.colour} · ${result.size}`,
          duration: 4000,
        });
      }
    } catch (err) {
      setIsRolling(false);
      toast.error("Bet failed", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }, [
    selectedColour,
    selectedSize,
    colourAmount,
    sizeAmount,
    placeBet,
    rollAndSettle,
  ]);

  const handleReset = useCallback(async () => {
    try {
      await resetBalance();
      toast.success("Balance reset to 1000 credits!");
    } catch {
      toast.error("Failed to reset balance");
    }
  }, [resetBalance]);

  const currentYear = new Date().getFullYear();
  const hostname = encodeURIComponent(window.location.hostname);

  return (
    <TooltipProvider>
      <div className="casino-bg relative min-h-screen">
        <div className="relative z-10 min-h-screen flex flex-col">
          {/* ─── Header ─── */}
          <header className="relative border-b border-white/10 bg-black/40 backdrop-blur-md">
            <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
              {/* Title */}
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 opacity-20" />
                  <span className="text-2xl">🎲</span>
                </div>
                <div>
                  <h1 className="font-display font-black text-xl leading-none tracking-tight text-game-gold">
                    COLOUR BIG SMALL
                  </h1>
                  <p className="text-muted-foreground text-xs font-mono tracking-wider uppercase mt-0.5">
                    AI Hack Prediction
                  </p>
                </div>
              </div>

              {/* Balance + Reset */}
              <div className="flex items-center gap-3">
                <div
                  data-ocid="game.balance_display"
                  className="game-panel rounded-xl px-4 py-2 flex items-center gap-2"
                >
                  <Trophy className="h-4 w-4 text-game-gold" />
                  {balanceLoading ? (
                    <Skeleton className="h-5 w-20 bg-muted" />
                  ) : (
                    <span className="font-mono font-bold text-game-gold text-lg">
                      {Number(balance ?? 0n).toLocaleString()}
                      <span className="text-muted-foreground text-xs ml-1 font-normal">
                        cr
                      </span>
                    </span>
                  )}
                </div>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      data-ocid="game.reset_button"
                      variant="outline"
                      size="sm"
                      className="border-game-gold/40 text-game-gold hover:bg-game-gold/10 hover:border-game-gold font-mono"
                      disabled={resetting}
                    >
                      {resetting ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                      <span className="ml-1.5 hidden sm:inline">Reset</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="bg-card border-border">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Reset Balance?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will reset your balance to 1000 credits. Your
                        history will be kept.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel data-ocid="game.reset.cancel_button">
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        data-ocid="game.reset.confirm_button"
                        onClick={handleReset}
                        className="bg-game-gold text-black hover:bg-game-gold/90"
                      >
                        Reset Balance
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </header>

          {/* ─── Main Game Area ─── */}
          <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: AI + Betting */}
            <div className="lg:col-span-1 flex flex-col gap-4">
              {/* ─── AI Panel ─── */}
              <div
                data-ocid="ai.prediction_panel"
                className="game-panel ai-panel rounded-2xl p-4 gold-border"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Brain className="h-5 w-5 text-game-gold animate-pulse-glow" />
                    </div>
                    <h2 className="font-display font-bold text-sm uppercase tracking-widest text-game-gold">
                      AI Oracle
                    </h2>
                  </div>
                  <Button
                    data-ocid="ai.predict_button"
                    onClick={handleGetAIPrediction}
                    disabled={aiLoading}
                    size="sm"
                    className="bg-game-gold/10 border border-game-gold/40 text-game-gold hover:bg-game-gold/20 font-mono text-xs"
                    variant="outline"
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Zap className="h-3 w-3 mr-1" />
                        Predict
                      </>
                    )}
                  </Button>
                </div>

                <AnimatePresence mode="wait">
                  {aiLoading ? (
                    <motion.div
                      key="loading"
                      className="space-y-2 py-2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
                          Scanning patterns
                        </span>
                        <span className="text-game-gold text-xs animate-flicker">
                          ▌
                        </span>
                      </div>
                      <Skeleton className="h-3 w-full bg-muted/60" />
                      <Skeleton className="h-3 w-3/4 bg-muted/60" />
                      <Skeleton className="h-3 w-1/2 bg-muted/60" />
                    </motion.div>
                  ) : aiPrediction ? (
                    <motion.div
                      key="prediction"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-3"
                    >
                      {/* Colour prediction */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
                            Colour
                          </span>
                          <ColourBadge
                            colour={aiPrediction.colour as GameColour}
                            size="sm"
                            animated
                          />
                        </div>
                        <div className="relative h-2 rounded-full bg-muted overflow-hidden">
                          <motion.div
                            className={`absolute inset-y-0 left-0 rounded-full ${
                              colourConfig[aiPrediction.colour as GameColour]
                                ?.dot ?? "bg-primary"
                            }`}
                            initial={{ width: 0 }}
                            animate={{
                              width: `${Number(aiPrediction.colourConfidence)}%`,
                            }}
                            transition={{ duration: 1, ease: "easeOut" }}
                          />
                        </div>
                        <p className="text-right text-xs font-mono text-muted-foreground">
                          {Number(aiPrediction.colourConfidence)}% confidence
                        </p>
                      </div>

                      {/* Size prediction */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
                            Size
                          </span>
                          <SizeBadge
                            size={aiPrediction.size as GameSize}
                            animated
                          />
                        </div>
                        <div className="relative h-2 rounded-full bg-muted overflow-hidden">
                          <motion.div
                            className={`absolute inset-y-0 left-0 rounded-full ${
                              aiPrediction.size === "Big"
                                ? "bg-amber-400"
                                : "bg-sky-400"
                            }`}
                            initial={{ width: 0 }}
                            animate={{
                              width: `${Number(aiPrediction.sizeConfidence)}%`,
                            }}
                            transition={{
                              duration: 1,
                              ease: "easeOut",
                              delay: 0.2,
                            }}
                          />
                        </div>
                        <p className="text-right text-xs font-mono text-muted-foreground">
                          {Number(aiPrediction.sizeConfidence)}% confidence
                        </p>
                      </div>

                      <button
                        type="button"
                        className="w-full text-xs font-mono text-game-gold/60 hover:text-game-gold text-center border border-game-gold/20 hover:border-game-gold/40 rounded-lg py-1.5 transition-colors"
                        onClick={() => {
                          if (aiPrediction.colour)
                            setSelectedColour(
                              aiPrediction.colour as GameColour,
                            );
                          if (aiPrediction.size)
                            setSelectedSize(aiPrediction.size as GameSize);
                          toast.info("Applied AI prediction to bets");
                        }}
                      >
                        ⚡ Apply AI Suggestion
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="empty"
                      className="py-4 text-center"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    >
                      <div className="text-4xl mb-2 opacity-30">🔮</div>
                      <p className="text-xs text-muted-foreground font-mono">
                        Hit Predict to get AI analysis
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* ─── Betting Panel ─── */}
              <div className="game-panel rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="h-4 w-4 text-game-gold" />
                  <h2 className="font-display font-bold text-sm uppercase tracking-widest text-game-gold">
                    Place Bets
                  </h2>
                </div>

                {/* Colour bets */}
                <div>
                  <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-2">
                    Colour Bet
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {colourButtons.map((btn) => (
                      <motion.button
                        key={btn.label}
                        data-ocid={`bet.colour_${btn.label.toLowerCase()}_button`}
                        className={`relative rounded-xl border px-2 py-3 text-sm font-bold font-mono uppercase tracking-wide transition-all ${
                          selectedColour === btn.label
                            ? `${btn.activeBg} ${btn.glow}`
                            : btn.bg
                        }`}
                        onClick={() =>
                          setSelectedColour((prev) =>
                            prev === btn.label ? null : btn.label,
                          )
                        }
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                        aria-pressed={selectedColour === btn.label}
                      >
                        <span
                          className={`block w-3 h-3 rounded-full mx-auto mb-1 ${colourConfig[btn.label]?.dot ?? ""}`}
                        />
                        {btn.label}
                        {selectedColour === btn.label && (
                          <motion.div
                            className="absolute inset-0 rounded-xl ring-2 ring-white/30"
                            layoutId="colour-select-ring"
                          />
                        )}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Colour chip amount */}
                <AnimatePresence>
                  {selectedColour && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="text-xs text-muted-foreground font-mono mb-2">
                        Colour bet amount:
                      </p>
                      <ChipSelector
                        selected={colourAmount}
                        onSelect={setColourAmount}
                        disabled={isRolling}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Size bets */}
                <div>
                  <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-2">
                    Size Bet
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {sizeButtons.map((btn) => (
                      <motion.button
                        key={btn.label}
                        data-ocid={`bet.size_${btn.label.toLowerCase()}_button`}
                        className={`rounded-xl border px-3 py-3 text-sm font-bold font-mono uppercase tracking-wide transition-all ${
                          selectedSize === btn.label ? btn.activeBg : btn.bg
                        }`}
                        onClick={() =>
                          setSelectedSize((prev) =>
                            prev === btn.label ? null : btn.label,
                          )
                        }
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                        aria-pressed={selectedSize === btn.label}
                      >
                        <span className="mr-1">{btn.icon}</span>
                        {btn.label}
                        <span className="block text-xs font-normal mt-0.5 opacity-60">
                          {btn.label === "Big" ? "Sum ≥ 11" : "Sum ≤ 10"}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Size chip amount */}
                <AnimatePresence>
                  {selectedSize && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="text-xs text-muted-foreground font-mono mb-2">
                        Size bet amount:
                      </p>
                      <ChipSelector
                        selected={sizeAmount}
                        onSelect={setSizeAmount}
                        disabled={isRolling}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Center/Right Column: Dice + Result + History */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              {/* ─── Dice Zone ─── */}
              <div className="game-panel rounded-2xl p-6 flex flex-col items-center gold-border relative overflow-hidden">
                {/* Background decorative */}
                <div className="absolute inset-0 bg-gradient-radial from-amber-500/5 to-transparent pointer-events-none" />

                <h2 className="font-display font-black text-lg uppercase tracking-widest text-game-gold mb-6">
                  Dice Table
                </h2>

                {/* Dice row */}
                <div className="flex items-center justify-center gap-6 mb-6">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        delay: i * 0.1,
                        type: "spring",
                        stiffness: 200,
                      }}
                    >
                      <DiceFace
                        value={diceValues[i] ?? 1}
                        isRolling={isRolling}
                        delay={i * 0.1}
                      />
                    </motion.div>
                  ))}
                </div>

                {/* Sum indicator */}
                <AnimatePresence mode="wait">
                  {!isRolling && rollResult && (
                    <motion.div
                      key="sum"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="flex items-center gap-2 mb-4"
                    >
                      <span className="text-muted-foreground text-sm font-mono">
                        Sum:
                      </span>
                      <span className="text-2xl font-black font-mono text-foreground">
                        {rollResult.dice.reduce((a, b) => a + b, 0)}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Result badges */}
                <AnimatePresence mode="wait">
                  {isRolling ? (
                    <motion.div
                      key="rolling"
                      data-ocid="bet.loading_state"
                      className="flex flex-col items-center gap-2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <Loader2 className="h-8 w-8 animate-spin text-game-gold" />
                      <p className="text-sm font-mono text-muted-foreground animate-pulse">
                        Rolling dice...
                      </p>
                    </motion.div>
                  ) : rollResult ? (
                    <motion.div
                      key="result"
                      data-ocid="result.panel"
                      className="flex flex-col items-center gap-3"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                    >
                      <div className="flex items-center gap-3">
                        <ColourBadge
                          colour={rollResult.colour}
                          size="lg"
                          animated
                        />
                        <SizeBadge
                          size={rollResult.size}
                          badgeSize="lg"
                          animated
                        />
                      </div>

                      {rollResult.winnings > 0n ? (
                        <motion.div
                          data-ocid="result.success_state"
                          className="flex items-center gap-2 bg-game-gold/15 border border-game-gold/40 rounded-xl px-5 py-2"
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{
                            delay: 0.3,
                            type: "spring",
                            stiffness: 300,
                          }}
                        >
                          <Trophy className="h-4 w-4 text-game-gold" />
                          <span className="font-black font-mono text-game-gold text-lg">
                            +{Number(rollResult.winnings)} cr
                          </span>
                        </motion.div>
                      ) : (
                        <motion.div
                          data-ocid="result.error_state"
                          className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 rounded-xl px-5 py-2"
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: 0.3 }}
                        >
                          <span className="font-mono text-rose-400 text-sm">
                            No win — better luck next time!
                          </span>
                        </motion.div>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="idle"
                      className="text-center py-2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    >
                      <p className="text-muted-foreground text-sm font-mono">
                        Place your bets &amp; roll the dice
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Win burst particles */}
                <AnimatePresence>
                  {showWinBurst && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      {Array.from({ length: 12 }, (_, i) => i).map((i) => (
                        <motion.div
                          key={`burst-${i}`}
                          className="absolute w-2 h-2 rounded-full bg-game-gold"
                          initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
                          animate={{
                            scale: [0, 1, 0.5],
                            x: Math.cos((i / 12) * Math.PI * 2) * 120,
                            y: Math.sin((i / 12) * Math.PI * 2) * 120,
                            opacity: 0,
                          }}
                          transition={{
                            duration: 1.2,
                            delay: i * 0.05,
                            ease: "easeOut",
                          }}
                        />
                      ))}
                    </div>
                  )}
                </AnimatePresence>

                {/* Roll button */}
                <div className="mt-6 w-full max-w-xs">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        data-ocid="bet.roll_button"
                        onClick={handleRoll}
                        disabled={
                          isRolling || (!selectedColour && !selectedSize)
                        }
                        className="w-full h-14 text-lg font-display font-black uppercase tracking-widest bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black border-0 rounded-xl disabled:opacity-40"
                        style={{
                          boxShadow: isRolling
                            ? "none"
                            : "0 0 24px oklch(0.78 0.155 72 / 0.5), 0 4px 12px oklch(0 0 0 / 0.4)",
                        }}
                      >
                        {isRolling ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <>🎲 Place Bet &amp; Roll</>
                        )}
                      </Button>
                    </TooltipTrigger>
                    {!selectedColour && !selectedSize ? (
                      <TooltipContent>
                        Select at least one bet to roll
                      </TooltipContent>
                    ) : null}
                  </Tooltip>
                </div>
              </div>

              {/* ─── History Panel ─── */}
              <div className="game-panel rounded-2xl p-4">
                <div className="flex items-center gap-2 mb-4">
                  <History className="h-4 w-4 text-game-gold" />
                  <h2 className="font-display font-bold text-sm uppercase tracking-widest text-game-gold">
                    Recent Results
                  </h2>
                  <span className="text-xs text-muted-foreground font-mono ml-auto">
                    Last 20 rounds
                  </span>
                </div>

                {historyLoading ? (
                  <div className="flex gap-3 py-2">
                    {Array.from({ length: 8 }, (_, i) => i).map((i) => (
                      <Skeleton
                        key={`skel-${i}`}
                        className="w-10 h-10 rounded-full bg-muted/60 flex-shrink-0"
                      />
                    ))}
                  </div>
                ) : !history || history.length === 0 ? (
                  <div
                    data-ocid="history.empty_state"
                    className="text-center py-6 text-muted-foreground text-sm font-mono"
                  >
                    No history yet — play a round!
                  </div>
                ) : (
                  <ScrollArea className="w-full">
                    <div
                      data-ocid="history.list"
                      className="flex gap-3 pb-2 min-w-max"
                    >
                      {history.map((result: Result, idx: number) => {
                        const colour = result.colour as GameColour;
                        const cfg = colourConfig[colour];
                        const markerIdx = idx + 1;
                        return (
                          <motion.div
                            key={`hist-${idx}-${Number(result.timestamp)}`}
                            data-ocid={`history.item.${markerIdx}`}
                            className="flex flex-col items-center gap-1.5 flex-shrink-0"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{
                              delay: idx * 0.03,
                              type: "spring",
                              stiffness: 300,
                            }}
                          >
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div
                                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 cursor-default ${cfg?.dot ?? "bg-muted"} ${cfg?.border ?? "border-muted"}`}
                                  style={{
                                    opacity: 0.8,
                                    boxShadow:
                                      colour === "Red"
                                        ? "0 0 8px oklch(0.62 0.22 25 / 0.5)"
                                        : colour === "Green"
                                          ? "0 0 8px oklch(0.65 0.18 150 / 0.5)"
                                          : "0 0 8px oklch(0.58 0.22 300 / 0.5)",
                                  }}
                                >
                                  <span className="text-white text-xs font-mono font-bold">
                                    {result.dice
                                      .map((d) => Number(d))
                                      .reduce((a, b) => a + b, 0)}
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <div className="text-xs font-mono">
                                  <p>
                                    Dice:{" "}
                                    {result.dice
                                      .map((d) => Number(d))
                                      .join(" + ")}
                                  </p>
                                  <p>
                                    {result.colour} · {result.size}
                                  </p>
                                </div>
                              </TooltipContent>
                            </Tooltip>
                            <span
                              className={`text-[9px] font-mono uppercase ${
                                result.size === "Big"
                                  ? "text-amber-400"
                                  : "text-sky-400"
                              }`}
                            >
                              {result.size}
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                )}

                {/* Legend */}
                <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border/50">
                  {(["Red", "Green", "Violet"] as GameColour[]).map((c) => (
                    <div key={c} className="flex items-center gap-1.5">
                      <span
                        className={`w-3 h-3 rounded-full ${colourConfig[c]?.dot}`}
                      />
                      <span className="text-xs text-muted-foreground font-mono">
                        {c}
                      </span>
                    </div>
                  ))}
                  <div className="ml-auto flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-amber-400 text-xs">▲</span>
                      <span className="text-xs text-muted-foreground font-mono">
                        Big ≥11
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sky-400 text-xs">▼</span>
                      <span className="text-xs text-muted-foreground font-mono">
                        Small ≤10
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ─── Payout Table ─── */}
              <div className="game-panel rounded-2xl p-4">
                <h3 className="font-display font-bold text-sm uppercase tracking-widest text-game-gold mb-3">
                  Payout Rules
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs font-mono">
                  {[
                    {
                      label: "Red (4–10)",
                      range: "Sum 4–10",
                      payout: "2×",
                      colour: "text-game-red",
                    },
                    {
                      label: "Green (11–17)",
                      range: "Sum 11–17",
                      payout: "2×",
                      colour: "text-game-green",
                    },
                    {
                      label: "Violet (3 or 18)",
                      range: "Sum 3 or 18",
                      payout: "2×",
                      colour: "text-game-violet",
                    },
                    {
                      label: "Big",
                      range: "Sum ≥ 11",
                      payout: "2×",
                      colour: "text-amber-300",
                    },
                    {
                      label: "Small",
                      range: "Sum ≤ 10",
                      payout: "2×",
                      colour: "text-sky-300",
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="bg-muted/30 rounded-lg px-3 py-2 flex flex-col gap-0.5"
                    >
                      <span className={`font-bold ${row.colour}`}>
                        {row.label}
                      </span>
                      <span className="text-muted-foreground text-[10px]">
                        {row.range}
                      </span>
                      <span className="text-game-gold">{row.payout}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </main>

          {/* ─── Footer ─── */}
          <footer className="border-t border-white/10 bg-black/30 backdrop-blur-sm py-4">
            <div className="max-w-7xl mx-auto px-4 flex items-center justify-center">
              <p className="text-xs text-muted-foreground font-mono">
                © {currentYear}. Built with ❤ using{" "}
                <a
                  href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${hostname}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-game-gold hover:text-game-gold/80 transition-colors"
                >
                  caffeine.ai
                </a>
              </p>
            </div>
          </footer>
        </div>
      </div>

      <Toaster
        theme="dark"
        position="top-right"
        toastOptions={{
          style: {
            background: "oklch(0.14 0.025 30)",
            border: "1px solid oklch(0.28 0.04 60 / 0.5)",
            color: "oklch(0.95 0.02 90)",
            fontFamily: '"Geist Mono", monospace',
          },
        }}
      />
    </TooltipProvider>
  );
}
