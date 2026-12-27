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

export type TeamColor = 'red' | 'black';

export type AiSeat = 1 | 2 | 3;

export type Language = 'ru' | 'en';

export type AiSpeed = 'fast' | 'normal' | 'relaxed';

export type AiDifficulty = 'easy' | 'medium' | 'hard';

/** Top permanent trump card: ♣7 («Кочерга») or ♣6 («Шаха») */
export type TopTrumpMode = 'seven' | 'six';

/** Exact 30/90 split rule: does 30 pts give 4 pts (strict) or 2 pts (safe)? */
export type Even30Rule = 'penalty4' | 'penalty2';

/** Play for penalty points (12 = lose) or win points (12 = win) */
export type ScoringMode = 'penalty' | 'win';

/** Zero points (shutout) rule: 6 points, Dry Kozel (+1 game win, +0 pts), or Clear Score (reset opponent/own score to 0) */
export type ShutoutRule = 'sixPoints' | 'dryKozel' | 'clearOpponentScore';

/** 60:60 Eggs rule: title only at end of game, or also carry +2 pts to next round */
export type EggsRule = 'titleOnly' | 'carryPlus2';

/** All 4 Queens in one hand: off, auto reshuffle, or Order Game (must take all 8 tricks or lose 4 pts) */
export type FourQueensRule = 'off' | 'autoReshuffle' | 'orderGame';

/** Special end-of-game titles for decisive shutout/near-shutout wins */
export type GameEndTitle = 'blind' | 'oneEyed' | null;

export type CardFaceStyle = 'classic' | 'russian' | 'minimal';

export type CardBackStyle =
  | 'crimson'
  | 'navy'
  | 'emerald'
  | 'obsidian'
  | 'tartan'
  | 'moroccan'
  | 'argyle'
  | 'gzhel';

export type TrumpRevealStyle = 'openTop' | 'blindThree' | 'fourTableCards';

export interface GameSettings {
  /** Which team color the human player & partner play as: Красные (red) or Чёрные (black) */
  playerTeamColor: TeamColor;
  /** Top permanent trump: ♣7 («Кочерга») or ♣6 («Шаха») */
  topTrumpMode: TopTrumpMode;
  /** Play for penalty points (first to 12 loses) or win points (first to 12 wins) */
  scoringMode: ScoringMode;
  /** Zero-point shutout rule: 6 points, Сухой козёл, or Clear Score */
  shutoutRule: ShutoutRule;
  /** 60:60 Eggs rule: Rotten Eggs title only at game end, or +2 carried to next round */
  eggsRule: EggsRule;
  /** Exact 30/90 rule: penalty4 (<=30 triggers 4 pts) or penalty2 (<30 triggers 4 pts, 30 triggers 2 pts) */
  even30Rule: Even30Rule;
  /** If any 8-card hand has <= 13 points after dealing, redeal (auto-skipped in 4 Table Cards / B3) */
  redealUnder13Points: boolean;
  /** All 4 Queens in one hand: off, auto reshuffle, or Order Game (all 8 tricks or -4 pts) */
  fourQueensRule: FourQueensRule;
  /** Allow optional Style 2: 3 cards blind choice on Round 2+ */
  allowBlindThree: boolean;
  /** Allow optional Style 3: 4 open table cards on Round 2+ */
  allowFourTableCards: boolean;
  /** Classic rule: catching opposing ♣Q with top trump (♣7/♣6) immediately awards 4 pts */
  catchQueenOfClubsRule: boolean;
  /** Classic rule: player with exactly 1 trump may pass it to partner in exchange for 1 non-trump card */
  allowSingleTrumpSwap: boolean;
  /** Show or hide live preliminary card points (0..120) during the round */
  showPreliminaryRoundPoints: boolean;
  /** Target score to finish a single game (classic = 12) */
  matchScoreLimit: number;
  /** Global default AI difficulty preset */
  aiDifficulty: AiDifficulty;
  /** Individual AI difficulty per bot seat (1 = Ivan, 2 = Partner, 3 = Olga) */
  aiSeatDifficulties: Record<AiSeat, AiDifficulty>;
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
  | 'dryKozel'
  | 'clearScore'
  | 'eggs'
  | 'queenCaught'
  | 'fourQueensFailed';

export interface RoundSummary {
  roundNumber: number;
  teamAPoints: number;
  teamBPoints: number;
  teamATricks: number;
  teamBTricks: number;
  scoringMode: ScoringMode;
  reason: RoundEndReason;
  /** Team that won the round (scored more card points, or caught opposing ♣Q) */
  roundWinnerTeam: Team | null;
  /** Team that lost the round */
  loserTeam: Team | null;
  /** Team whose 0..12 score increased this round (loser in penalty mode, winner in win mode) */
  scoredTeam: Team | null;
  /** Points added to `scoredTeam` in the current game (0 on Eggs, Сухой козёл, or Clear Score) */
  scoreAwarded: number;
  /** True if Сухой козёл granted +1 Game Win while current game continues with 0 pts added */
  dryKozelWinner: Team | null;
  /** Set if 120:0 Clear Score reset this team's score to 0 */
  clearedScoreTeam: Team | null;
  eggsApplied: number;
  eggsCarriedNext: number;
  /** Set if the current 0..12 game reached 12 and ended */
  gameWinner: Team | null;
  /** True if the winning/losing decisive score reached 14+ points («с хвостами») */
  wonWithTails: boolean;
  /** Set to 'blind' (12:0 / 14:0 — «Слепые») or 'oneEyed' (12:2 / 14:2 — «Одноглазые») */
  gameEndTitle: GameEndTitle;
  /** Set to the losing team if any 60:60 Eggs round occurred during this game («тухлые яйца») */
  rottenEggsTeam: Team | null;
}

export interface RevealedTableCard {
  seat: Seat;
  card: Card;
}

export interface TrumpRevealState {
  style: TrumpRevealStyle;
  chooserSeat: Seat;
  deck: Card[];
  revealedCards: RevealedTableCard[];
  nextDeckIndex: number;
  blindHand: Card[];
  partialHands: Record<Seat, Card[]>;
  needsRedeal: boolean;
  redealReason:
    | 'queenOfClubs'
    | 'topTrump'
    | 'threeHighCards'
    | 'queenCaughtOnTable'
    | null;
  redealCount: number;
  decidedTrump: Suit | null;
  awaitingSuitChoice: boolean;
}

export interface DealCheckState {
  kind:
    | 'lowPointsRedeal'
    | 'fourQueensAutoRedeal'
    | 'fourQueensHumanPrompt'
    | 'fourQueensAiDecision';
  seat: Seat;
  handPoints?: number;
  /** For AI 4-Queens decision: true = AI ordered game, false = AI chose reshuffle */
  aiOrdered?: boolean;
  /** Where to return if a Round 1 check triggers before trump choice */
  beforeFirstTrump?: boolean;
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
  revealCardsToHuman: boolean;
  checkedSeats: Seat[];
  teamASwapped: boolean;
  teamBSwapped: boolean;
}

export type GamePhase =
  | 'chooseFirstTrump'
  | 'chooseRevealStyle'
  | 'revealingTrump'
  | 'dealCheck'
  | 'trumpSwap'
  | 'playing'
  | 'trickComplete'
  | 'roundOver'
  | 'gameOver';

export interface GameState {
  phase: GamePhase;
  roundNumber: number;
  totalRoundsPlayed: number;
  trumpSuit: Suit;
  roundTopTrumpMode: TopTrumpMode;
  trumpChooserSeat: Seat;
  trumpReveal: TrumpRevealState | null;
  dealCheck: DealCheckState | null;
  /** Set if a player with all 4 Queens ordered the game (their team must win all 8 tricks or lose 4 pts) */
  orderedFourQueensTeam: Team | null;
  trumpSwap: TrumpSwapState | null;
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
  /** Current game score (0..12+): penalty points in `penalty` mode, win points in `win` mode */
  teamAScore: number;
  teamBScore: number;
  /** Cumulative games won across the entire session (includes Сухой козёл wins!) */
  teamAGamesWon: number;
  teamBGamesWon: number;
  pendingEggsBonus: number;
  /** True if any 60:60 round occurred during the current game (awards «тухлые яйца» to the game loser) */
  hadEggsInCurrentGame: boolean;
  lastRoundWinnerTeam: Team | null;
  lastRoundSummary: RoundSummary | null;
  settings: GameSettings;
}
