export type Suit = 'clubs' | 'spades' | 'hearts' | 'diamonds';

export type Rank = '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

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

export interface GameSettings {
  /** Classic rule: catching opposing ♣Q with ♣7 in the same trick immediately penalizes +4 */
  catchQueenOfClubsRule: boolean;
  /** Target penalty points to lose the match (classic = 12) */
  matchPenaltyLimit: number;
  /** Default trump suit (classic = clubs) */
  trumpSuit: Suit;
  aiSpeed: AiSpeed;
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

export type GamePhase =
  | 'playing'
  | 'trickComplete'
  | 'roundOver'
  | 'matchOver';

export interface GameState {
  phase: GamePhase;
  roundNumber: number;
  trumpSuit: Suit;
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
