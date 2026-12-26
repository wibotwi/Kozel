export type Suit = 'clubs' | 'spades' | 'hearts' | 'diamonds';

export type Rank = '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export type EffectiveSuit = 'trump' | Suit;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

/**
 * Seats arranged clockwise around the table:
 * 0 = South (Human player)
 * 1 = West (Opponent 1)
 * 2 = North (Partner)
 * 3 = East (Opponent 2)
 */
export type Seat = 0 | 1 | 2 | 3;

/**
 * Team A = Seats 0 & 2 (You & Partner)
 * Team B = Seats 1 & 3 (Opponents)
 */
export type Team = 'A' | 'B';

export type Language = 'ru' | 'en';

export type AiSpeed = 'fast' | 'normal' | 'relaxed';

export type AiDifficulty = 'easy' | 'medium' | 'hard';

/** Top permanent trump card: ♣7 («Кочерга») or ♣6 («Шаха») */
export type TopTrumpMode = 'seven' | 'six';

/** Exact 30/90 split rule: does 30 pts give +4 penalty (strict) or +2 penalty (safe)? */
export type Even30Rule = 'penalty4' | 'penalty2';

export type CardFaceStyle = 'classic' | 'russian' | 'minimal';

export type CardBackStyle = 'crimson' | 'navy' | 'emerald' | 'obsidian';

export type TrumpRevealStyle = 'openTop' | 'blindThree' | 'fourTableCards';

export type TrumpSelectionMode = 'openTopAlways' | 'chooseStyle';

export interface GameSettings {
  /** Top permanent trump: ♣7 («Кочерга») or ♣6 («Шаха») */
  topTrumpMode: TopTrumpMode;
  /** Exact 30/90 rule: penalty4 (<=30 gets +4) or penalty2 (<30 gets +4, 30 gets +2) */
  even30Rule: Even30Rule;
  /** Classic rule: catching opposing ♣Q with top trump (♣7/♣6) immediately penalizes +4 */
  catchQueenOfClubsRule: boolean;
  /** Before each round: always open top card (default) or let starter choose from 3 reveal styles */
  trumpSelectionMode: TrumpSelectionMode;
  /** Classic rule: player with exactly 1 trump may pass it to partner in exchange for 1 non-trump card */
  allowSingleTrumpSwap: boolean;
  /** Target penalty points to lose the match (classic = 12) */
  matchPenaltyLimit: number;
  aiDifficulty: AiDifficulty;
  aiSpeed: AiSpeed;
  cardFaceStyle: CardFaceStyle;
  cardBackStyle: CardBackStyle;
  language: Language;
}

export interface TrickPlay {
  seat: Seat;
  card: Card;
}

export interface CompletedTrick {
  plays: TrickPlay[];
  winnerSeat: Seat;
  winnerTeam: Team;
  points: number;
  caughtQueenOfClubs: boolean;
  caughtQueenTeam: Team | null;
}

export type RoundEndReason =
  | 'normal'
  | 'under30'
  | 'shutout'
  | 'eggs'
  | 'queenCaught';

export interface RoundSummary {
  roundNumber: number;
  teamAPoints: number;
  teamBPoints: number;
  teamATricks: number;
  teamBTricks: number;
  reason: RoundEndReason;
  loserTeam: Team | null;
  penaltyAwarded: number;
  eggsApplied: number;
  eggsCarriedNext: number;
  matchWinner: Team | null;
}

export interface RevealedTableCard {
  seat: Seat;
  card: Card;
}

export interface TrumpRevealState {
  style: TrumpRevealStyle;
  chooserSeat: Seat;
  /** Current shuffled 32-card deck being dealt for this reveal */
  deck: Card[];
  /** Cards revealed face-up on the table during Style 1 or Style 3 */
  revealedCards: RevealedTableCard[];
  /** Next index in `deck` for sequential dealing (Style 1 & Style 3) */
  nextDeckIndex: number;
  /** Chooser's 3 blind cards in Style 2 */
  blindHand: Card[];
  /** Partial hands dealt during Style 3 (7 hidden cards per revealed seat) */
  partialHands: Record<Seat, Card[]>;
  /** True when ♣Q, top trump (♣7/♣6), or 3 consecutive high cards force a reshuffle */
  needsRedeal: boolean;
  redealReason: 'queenOfClubs' | 'topTrump' | 'threeHighCards' | null;
  redealCount: number;
  /** Set once the trump suit has been decided */
  decidedTrump: Suit | null;
  /** Waiting for human to pick suit in Style 2 */
  awaitingSuitChoice: boolean;
}

export type TrumpSwapStep =
  | 'humanOffer'
  | 'partnerOffersHuman'
  | 'humanPickReturnCard'
  | 'aiTeamSwap'
  | 'swapResult';

export interface TrumpSwapState {
  step: TrumpSwapStep;
  giverSeat: Seat;
  receiverSeat: Seat;
  offeredTrump: Card;
  returnedCard: Card | null;
  /** Whether the swapped cards are visible to the human player (Team A swaps only) */
  revealCardsToHuman: boolean;
  checkedSeats: Seat[];
  teamASwapped: boolean;
  teamBSwapped: boolean;
}

export type GamePhase =
  | 'chooseFirstTrump'
  | 'chooseRevealStyle'
  | 'revealingTrump'
  | 'trumpSwap'
  | 'playing'
  | 'trickComplete'
  | 'roundOver'
  | 'matchOver';

export interface GameState {
  phase: GamePhase;
  roundNumber: number;
  trumpSuit: Suit;
  /** Active top-trump mode locked for the current round */
  roundTopTrumpMode: TopTrumpMode;
  /** Seat responsible for choosing trump / reveal style this round */
  trumpChooserSeat: Seat;
  /** Non-null during `revealingTrump` phase */
  trumpReveal: TrumpRevealState | null;
  /** Non-null during `trumpSwap` phase */
  trumpSwap: TrumpSwapState | null;
  /** Last reveal style used (for status banner/UI feedback) */
  lastRevealStyle: TrumpRevealStyle | null;
  hands: Record<Seat, Card[]>;
  currentTrick: TrickPlay[];
  currentTurn: Seat;
  trickLeader: Seat;
  lastCompletedTrick: CompletedTrick | null;
  playedCards: Card[];
  teamARoundPoints: number;
  teamBRoundPoints: number;
  teamATricks: number;
  teamBTricks: number;
  teamAPenalty: number;
  teamBPenalty: number;
  pendingEggsBonus: number;
  lastRoundWinnerTeam: Team | null;
  lastRoundSummary: RoundSummary | null;
  settings: GameSettings;
}
