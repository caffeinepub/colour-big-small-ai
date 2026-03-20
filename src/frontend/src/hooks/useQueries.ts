import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Prediction, Result } from "../backend.d";
import { useActor } from "./useActor";

export function useBalance() {
  const { actor, isFetching } = useActor();
  return useQuery<bigint>({
    queryKey: ["balance"],
    queryFn: async () => {
      if (!actor) return 1000n;
      return actor.getBalance();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useHistory(count = 20n) {
  const { actor, isFetching } = useActor();
  return useQuery<Result[]>({
    queryKey: ["history", count.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getHistory(count);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAIPrediction() {
  const { actor } = useActor();
  return useMutation<Prediction>({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor available");
      return actor.getAIPrediction();
    },
  });
}

export function usePlaceBet() {
  const { actor } = useActor();
  return useMutation<
    string,
    Error,
    {
      colourBet: string;
      colourAmount: bigint;
      sizeBet: string;
      sizeAmount: bigint;
    }
  >({
    mutationFn: async ({ colourBet, colourAmount, sizeBet, sizeAmount }) => {
      if (!actor) throw new Error("No actor available");
      return actor.placeBet(colourBet, colourAmount, sizeBet, sizeAmount);
    },
  });
}

export function useRollAndSettle() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation<{
    winnings: bigint;
    dice: Array<bigint>;
    size: string;
    colour: string;
  }>({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor available");
      return actor.rollAndSettle();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["balance"] });
      queryClient.invalidateQueries({ queryKey: ["history"] });
    },
  });
}

export function useResetBalance() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("No actor available");
      return actor.resetBalance();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["balance"] });
    },
  });
}
