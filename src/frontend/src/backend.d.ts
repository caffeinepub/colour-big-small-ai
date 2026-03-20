import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Prediction {
    colourConfidence: bigint;
    size: string;
    colour: string;
    sizeConfidence: bigint;
}
export interface Result {
    dice: Array<bigint>;
    size: string;
    timestamp: bigint;
    colour: string;
}
export interface backendInterface {
    getAIPrediction(): Promise<Prediction>;
    getBalance(): Promise<bigint>;
    getHistory(count: bigint): Promise<Array<Result>>;
    placeBet(colourBet: string, colourAmount: bigint, sizeBet: string, sizeAmount: bigint): Promise<string>;
    resetBalance(): Promise<void>;
    rollAndSettle(): Promise<{
        winnings: bigint;
        dice: Array<bigint>;
        size: string;
        colour: string;
    }>;
}
