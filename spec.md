# Colour Big Small AI Hack Prediction

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- A prediction game inspired by the "Colour Big Small" betting game (common in Southeast Asian casinos/hack games)
- Players predict the outcome of a dice roll result: colour (Red/Green/Violet) and size (Big/Small)
- AI-powered prediction suggestions using pattern analysis of recent results
- Game history log showing past results
- Bet placement UI with chip/credit system
- Round results display with animated dice
- Leaderboard or balance tracker per session

### Modify
N/A

### Remove
N/A

## Implementation Plan
1. Backend (Motoko):
   - Store game state: current round, player balance, bet history, result history
   - `placeBet(betType: Text, betValue: Text, amount: Nat)` — player places a bet on colour or size
   - `rollDice()` — generate pseudo-random dice result (1-6, three dice), determine colour (sum determines Red/Green/Violet) and size (Big >= 11, Small <= 10)
   - `getHistory()` — return last N results
   - `getBalance()` — return player's current balance
   - `getAIPrediction()` — analyze recent result history and return suggested bet (colour + size) based on frequency/trend analysis
   - `resetGame()` — reset balance and history for new session

2. Frontend (React):
   - Landing/game board showing dice roll area
   - Bet panel: choose colour (Red, Green, Violet) and size (Big, Small) with chip amounts
   - "Get AI Prediction" button showing AI-suggested bet with confidence
   - Roll/Play button to submit bet and trigger dice animation
   - Result display: animated dice, outcome colour and size
   - Balance tracker at top
   - History panel showing recent results as coloured chips
   - Responsive, vibrant casino-style design
