import Array "mo:core/Array";
import Int "mo:core/Int";
import List "mo:core/List";
import Nat "mo:core/Nat";
import Order "mo:core/Order";
import Principal "mo:core/Principal";
import Random "mo:core/Random";
import Map "mo:core/Map";
import Runtime "mo:core/Runtime";
import Text "mo:core/Text";
import Time "mo:core/Time";

actor {
  type GameState = {
    balance : Nat;
    pendingBet : ?Bet;
  };

  type Bet = {
    colourBet : Text;
    colourAmount : Nat;
    sizeBet : Text;
    sizeAmount : Nat;
  };

  type Result = {
    dice : [Nat];
    colour : Text;
    size : Text;
    timestamp : Int;
  };

  type Prediction = {
    colour : Text;
    colourConfidence : Nat;
    size : Text;
    sizeConfidence : Nat;
  };

  let accounts = Map.empty<Principal, GameState>();
  let history = List.empty<Result>();

  public shared ({ caller }) func getBalance() : async Nat {
    switch (accounts.get(caller)) {
      case (?state) { state.balance };
      case (null) {
        accounts.add(caller, { balance = 1000; pendingBet = null });
        1000;
      };
    };
  };

  public shared ({ caller }) func placeBet(colourBet : Text, colourAmount : Nat, sizeBet : Text, sizeAmount : Nat) : async Text {
    if (colourAmount == 0 and sizeAmount == 0) { Runtime.trap("Must place at least one bet.") };
    let state = switch (accounts.get(caller)) {
      case (?state) { state };
      case (null) {
        let newState = { balance = 1000; pendingBet = null };
        accounts.add(caller, newState);
        newState;
      };
    };

    let totalBet = colourAmount + sizeAmount;
    if (totalBet > state.balance) { Runtime.trap("Insufficient balance."); };

    let bet : Bet = {
      colourBet;
      colourAmount;
      sizeBet;
      sizeAmount;
    };
    let newState = { balance = state.balance - totalBet; pendingBet = ?bet };
    accounts.add(caller, newState);
    "ok";
  };

  public shared ({ caller }) func rollAndSettle() : async { dice : [Nat]; colour : Text; size : Text; winnings : Int } {
    let random = Random.crypto();
    let dice1 = (await* random.natRange(1, 7)).toNat();
    let dice2 = (await* random.natRange(1, 7)).toNat();
    let dice3 = (await* random.natRange(1, 7)).toNat();
    let dice = [dice1, dice2, dice3];

    let sum = dice1 + dice2 + dice3;
    let size = if (sum >= 11) { "Big" } else { "Small" };
    let colour = if (sum == 3 or sum == 18) { "Violet" } else if (sum <= 10) { "Red" } else { "Green" };

    let result : Result = {
      dice;
      colour;
      size;
      timestamp = Time.now();
    };

    switch (accounts.get(caller)) {
      case (?state) {
        var winnings : Int = 0;
        var newBalance = state.balance;

        switch (state.pendingBet) {
          case (?bet) {
            winnings += checkBet(bet, colour, size);
            newBalance += winnings.toNat();
          };
          case (null) {};
        };

        let newState = {
          balance = newBalance;
          pendingBet = null;
        };
        accounts.add(caller, newState);

        history.add(result);
        if (history.size() > 50) {
          let oldHistory = history.toArray();
          history.clear();
          let trimmed = oldHistory.sliceToArray(1, oldHistory.size());
          history.addAll(trimmed.values());
        };

        {
          dice;
          colour;
          size;
          winnings;
        };
      };
      case (null) { Runtime.trap("No balance found.") };
    };
  };

  func checkBet(bet : Bet, resultColour : Text, resultSize : Text) : Int {
    var winnings : Int = 0;
    if (bet.colourBet != "" and bet.colourBet == resultColour) {
      winnings += bet.colourAmount * 2;
    };
    if (bet.sizeBet != "" and bet.sizeBet == resultSize) {
      winnings += bet.sizeAmount * 2;
    };
    winnings;
  };

  module Result {
    public func compareTimestamp(a : Result, b : Result) : Order.Order {
      Int.compare(a.timestamp, b.timestamp);
    };
  };

  public shared ({ caller }) func getHistory(count : Nat) : async [Result] {
    let historyArray = history.toArray();
    if (count >= historyArray.size()) {
      return historyArray.reverse().sort(Result.compareTimestamp);
    };
    let limitedHistory = historyArray.sliceToArray(0, count);
    limitedHistory.reverse().sort(Result.compareTimestamp);
  };

  public shared ({ caller }) func getAIPrediction() : async Prediction {
    let count = 20;
    let recentResults = if (history.size() >= count) {
      history.toArray().sliceToArray(0, count);
    } else {
      history.toArray();
    };

    var redCount = 0;
    var greenCount = 0;
    var violetCount = 0;
    var bigCount = 0;
    var smallCount = 0;
    for (result in recentResults.values()) {
      switch (result.colour) {
        case ("Red") { redCount += 1 };
        case ("Green") { greenCount += 1 };
        case ("Violet") { violetCount += 1 };
        case (_) {};
      };
      switch (result.size) {
        case ("Big") { bigCount += 1 };
        case ("Small") { smallCount += 1 };
        case (_) {};
      };
    };

    let total = recentResults.size();
    if (total == 0) {
      return {
        colour = "Red";
        colourConfidence = 33;
        size = "Big";
        sizeConfidence = 50;
      };
    };

    let redPct = (redCount * 100) / total;
    let greenPct = (greenCount * 100) / total;
    let violetPct = (violetCount * 100) / total;
    let bigPct = (bigCount * 100) / total;
    let smallPct = (smallCount * 100) / total;

    var predictedColour = "Red";
    var colourConfidence = redPct;
    if (greenPct > colourConfidence) {
      predictedColour := "Green";
      colourConfidence := greenPct;
    };
    if (violetPct > colourConfidence) {
      predictedColour := "Violet";
      colourConfidence := violetPct;
    };

    let predictedSize = if (bigPct >= smallPct) { "Big" } else { "Small" };
    let sizeConfidence = if (bigPct >= smallPct) { bigPct } else { smallPct };

    {
      colour = predictedColour;
      colourConfidence;
      size = predictedSize;
      sizeConfidence;
    };
  };

  public shared ({ caller }) func resetBalance() : async () {
    let newState = { balance = 1000; pendingBet = null };
    accounts.add(caller, newState);
  };
};
