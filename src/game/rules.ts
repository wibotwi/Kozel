import {
  Card,
  CompletedTrick,
  EffectiveSuit,
  EggsRule,
  Even30Rule,
  FourQueensRule,
  GameEndTitle,
  GameSettings,
  Rank,
  RevealedTableCard,
  RoundEndReason,
  RoundSummary,
  ScoringMode,
  Seat,
  ShutoutRule,
  Suit,
  Team,
  TopTrumpMode,
  TrickPlay,
  TrumpRevealStyle,
} from './types';

export const SUITS: readonly Suit[] = ['clubs', 'spades', 'hearts', 'diamonds'];
export const BASE_RANKS: readonly Rank[] = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export const DEFAULT_SETTINGS: GameSettings = {
  playerTeamColor: 'red',
  topTrumpMode: 'seven',
  scoringMode: 'penalty',
  shutoutRule: 'sixPoints',
  eggsRule: 'carryPlus2',
  even30Rule: 'penalty4',
  redealUnder13Points: true,
  fourQueensRule: 'orderGame',
  allowBlindThree: true,
  allowFourTableCards: true,
  catchQueenOfClubsRule: true,
  allowSingleTrumpSwap: true,
  showPreliminaryRoundPoints: true,
  matchScoreLimit: 12,
  aiDifficulty: 'medium',
  aiSeatDifficulties: {
    1: 'medium',
    2: 'medium',
    3: 'medium',
  },
  aiSpeed: 'normal',
  cardFaceStyle: 'classic',
  cardBackStyle: 'crimson',
  language: 'ru',
};

export const CARD_POINTS: Record<Rank, number> = {
  A: 11,
  '10': 10,
  K: 4,
  Q: 3,
  J: 2,
  '9': 0,
  '8': 0,
  '7': 0,
  '6': 0,
};

/** Suit hierarchy for Queens and Jacks (strongest to weakest) */
const PERMANENT_TRUMP_SUIT_STRENGTH: Record<Suit, number> = {
  clubs: 4,
  spades: 3,
  hearts: 2,
  diamonds: 1,
};

/** Non-trump rank strength (highest to lowest: A, 10, K, 9, 8, 7, 6) */
export const PLAIN_RANK_STRENGTH: Record<Rank, number> = {
  A: 7,
  '10': 6,
  K: 5,
  '9': 4,
  '8': 3,
  '7': 2,
  '6': 1,
  Q: 0,
  J: 0,
};

export function createCard(suit: Suit, rank: Rank): Card {
  return { id: `${rank}_${suit}`, suit, rank };
}

export function createDeck(topTrumpMode: TopTrumpMode = 'seven'): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of BASE_RANKS) {
      if (topTrumpMode === 'six' && suit === 'clubs' && rank === '7') {
        deck.push(createCard('clubs', '6'));
      } else {
        deck.push(createCard(suit, rank));
      }
    }
  }
  return deck;
}

export function shuffleDeck(deck: Card[], rng: () => number = Math.random): Card[] {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function getTeamForSeat(seat: Seat): Team {
  return seat === 0 || seat === 2 ? 'A' : 'B';
}

export function getPartnerSeat(seat: Seat): Seat {
  return ((seat + 2) % 4) as Seat;
}

export function getNextSeat(seat: Seat): Seat {
  return ((seat + 1) % 4) as Seat;
}

export function getCardPoints(card: Card): number {
  return CARD_POINTS[card.rank];
}

export function getTopTrumpRank(topTrumpMode: TopTrumpMode = 'seven'): Rank {
  return topTrumpMode === 'six' ? '6' : '7';
}

/**
 * Live-converts ♣7 ↔ ♣6 when the player toggles Top Trump mode mid-game
 * so all cards on table and in hands redraw instantaneously.
 */
export function convertCardTopTrumpMode(
  card: Card,
  nextMode: TopTrumpMode
): Card {
  if (card.suit === 'clubs' && (card.rank === '7' || card.rank === '6')) {
    const targetRank: Rank = nextMode === 'six' ? '6' : '7';
    if (card.rank !== targetRank) {
      return createCard('clubs', targetRank);
    }
  }
  return card;
}

export function getAiDifficultyForSeat(
  settings: GameSettings,
  seat: Seat
): GameSettings['aiDifficulty'] {
  if (seat === 1 || seat === 2 || seat === 3) {
    return settings.aiSeatDifficulties?.[seat] ?? settings.aiDifficulty;
  }
  return settings.aiDifficulty;
}

export function isTopTrump(
  card: Card,
  topTrumpMode: TopTrumpMode = 'seven'
): boolean {
  return card.suit === 'clubs' && card.rank === getTopTrumpRank(topTrumpMode);
}

export function isKocherga(
  card: Card,
  topTrumpMode: TopTrumpMode = 'seven'
): boolean {
  return isTopTrump(card, topTrumpMode);
}

/**
 * Permanent high cards (Queens, Jacks, and top trump ♣7/♣6) do not decide the dominant suit
 * when opening cards before a round.
 */
export function isPermanentFaceCard(
  card: Card,
  topTrumpMode: TopTrumpMode = 'seven'
): boolean {
  return card.rank === 'J' || card.rank === 'Q' || isTopTrump(card, topTrumpMode);
}

/**
 * Checks whether opening this card triggers an IMMEDIATE reshuffle:
 * - Queen of Clubs (♣Q, the queen that gets caught)
 * - Top trump (♣7 Кочерга or ♣6 Шаха, the card that catches ♣Q)
 */
export function getImmediateReshuffleReason(
  card: Card,
  topTrumpMode: TopTrumpMode = 'seven'
): 'queenOfClubs' | 'topTrump' | null {
  if (card.suit === 'clubs' && card.rank === 'Q') return 'queenOfClubs';
  if (isTopTrump(card, topTrumpMode)) return 'topTrump';
  return null;
}

/**
 * Returns the list of allowed reveal styles for Round 2+.
 * Open Top Card (`openTop`) is always available; `blindThree` and `fourTableCards`
 * are individually toggleable in Settings.
 */
export function getAllowedRevealStyles(
  settings: Pick<GameSettings, 'allowBlindThree' | 'allowFourTableCards'>
): TrumpRevealStyle[] {
  const styles: TrumpRevealStyle[] = ['openTop'];
  if (settings.allowBlindThree) styles.push('blindThree');
  if (settings.allowFourTableCards) styles.push('fourTableCards');
  return styles;
}

export function isTrump(
  card: Card,
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): boolean {
  if (isTopTrump(card, topTrumpMode)) return true;
  if (card.rank === 'Q' || card.rank === 'J') return true;
  return card.suit === trumpSuit;
}

export function getEffectiveSuit(
  card: Card,
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): EffectiveSuit {
  return isTrump(card, trumpSuit, topTrumpMode) ? 'trump' : card.suit;
}

export function getTrumpPower(
  card: Card,
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): number {
  if (!isTrump(card, trumpSuit, topTrumpMode)) return 0;
  if (isTopTrump(card, topTrumpMode)) return 100;
  if (card.rank === 'Q') return 80 + PERMANENT_TRUMP_SUIT_STRENGTH[card.suit];
  if (card.rank === 'J') return 70 + PERMANENT_TRUMP_SUIT_STRENGTH[card.suit];
  return 50 + PLAIN_RANK_STRENGTH[card.rank];
}

export function getCardTrickPower(
  card: Card,
  ledEffectiveSuit: EffectiveSuit,
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): number {
  if (isTrump(card, trumpSuit, topTrumpMode)) {
    return 100 + getTrumpPower(card, trumpSuit, topTrumpMode);
  }
  if (getEffectiveSuit(card, trumpSuit, topTrumpMode) === ledEffectiveSuit) {
    return PLAIN_RANK_STRENGTH[card.rank];
  }
  return 0;
}

export function getOrderedTrumpCards(
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): Card[] {
  return createDeck(topTrumpMode)
    .filter((c) => isTrump(c, trumpSuit, topTrumpMode))
    .sort(
      (a, b) =>
        getTrumpPower(b, trumpSuit, topTrumpMode) -
        getTrumpPower(a, trumpSuit, topTrumpMode)
    );
}

export function sortHand(
  hand: Card[],
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): Card[] {
  const suitOrder: Record<Suit, number> = {
    spades: 1,
    hearts: 2,
    diamonds: 3,
    clubs: 4,
  };
  return [...hand].sort((a, b) => {
    const aTrump = isTrump(a, trumpSuit, topTrumpMode);
    const bTrump = isTrump(b, trumpSuit, topTrumpMode);
    if (aTrump && bTrump) {
      return (
        getTrumpPower(b, trumpSuit, topTrumpMode) -
        getTrumpPower(a, trumpSuit, topTrumpMode)
      );
    }
    if (aTrump) return -1;
    if (bTrump) return 1;
    if (a.suit !== b.suit) {
      return suitOrder[a.suit] - suitOrder[b.suit];
    }
    return PLAIN_RANK_STRENGTH[b.rank] - PLAIN_RANK_STRENGTH[a.rank];
  });
}

export function sortHandPreTrump(
  hand: Card[],
  topTrumpMode: TopTrumpMode = 'seven'
): Card[] {
  const suitOrder: Record<Suit, number> = {
    clubs: 1,
    spades: 2,
    hearts: 3,
    diamonds: 4,
  };
  return [...hand].sort((a, b) => {
    const aPerm = isTopTrump(a, topTrumpMode) || isPermanentFaceCard(a, topTrumpMode);
    const bPerm = isTopTrump(b, topTrumpMode) || isPermanentFaceCard(b, topTrumpMode);
    if (aPerm && bPerm) {
      return (
        getTrumpPower(b, 'clubs', topTrumpMode) -
        getTrumpPower(a, 'clubs', topTrumpMode)
      );
    }
    if (aPerm) return -1;
    if (bPerm) return 1;
    if (a.suit !== b.suit) return suitOrder[a.suit] - suitOrder[b.suit];
    return PLAIN_RANK_STRENGTH[b.rank] - PLAIN_RANK_STRENGTH[a.rank];
  });
}

export function getTrumpCardsInHand(
  hand: Card[],
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): Card[] {
  return hand.filter((c) => isTrump(c, trumpSuit, topTrumpMode));
}

export function getLegalSwapReturnCards(
  hand: Card[],
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): Card[] {
  const nonTrumps = hand.filter((c) => !isTrump(c, trumpSuit, topTrumpMode));
  return nonTrumps.length > 0 ? nonTrumps : [...hand];
}

export function getLegalMoves(
  hand: Card[],
  currentTrick: TrickPlay[],
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven',
  canLeadTrump = true
): Card[] {
  if (currentTrick.length === 0) {
    if (!canLeadTrump) {
      const nonTrumps = hand.filter((c) => !isTrump(c, trumpSuit, topTrumpMode));
      if (nonTrumps.length > 0) {
        return nonTrumps;
      }
    }
    return [...hand];
  }
  const ledSuit = getEffectiveSuit(currentTrick[0].card, trumpSuit, topTrumpMode);
  const matching = hand.filter(
    (c) => getEffectiveSuit(c, trumpSuit, topTrumpMode) === ledSuit
  );
  return matching.length > 0 ? matching : [...hand];
}

export function isCardPlayable(
  card: Card,
  hand: Card[],
  currentTrick: TrickPlay[],
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven',
  canLeadTrump = true
): boolean {
  return getLegalMoves(
    hand,
    currentTrick,
    trumpSuit,
    topTrumpMode,
    canLeadTrump
  ).some((c) => c.id === card.id);
}

/**
 * Returns true if `seat` belongs to the team that owns the trump this round.
 */
export function isSeatTrumpOwner(seat: Seat, trumpChooserSeat: Seat): boolean {
  return getTeamForSeat(seat) === getTeamForSeat(trumpChooserSeat);
}

export function getCurrentTrickWinner(
  trick: TrickPlay[],
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): TrickPlay {
  if (trick.length === 0) {
    throw new Error('Cannot determine winner of an empty trick');
  }
  const ledSuit = getEffectiveSuit(trick[0].card, trumpSuit, topTrumpMode);
  let best = trick[0];
  let bestPower = getCardTrickPower(best.card, ledSuit, trumpSuit, topTrumpMode);

  for (let i = 1; i < trick.length; i++) {
    const play = trick[i];
    const power = getCardTrickPower(play.card, ledSuit, trumpSuit, topTrumpMode);
    if (power > bestPower) {
      best = play;
      bestPower = power;
    }
  }
  return best;
}

export function resolveTrick(
  plays: TrickPlay[],
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): CompletedTrick {
  if (plays.length !== 4) {
    throw new Error(`Expected 4 cards in a completed trick, got ${plays.length}`);
  }
  const winningPlay = getCurrentTrickWinner(plays, trumpSuit, topTrumpMode);
  const winnerTeam = getTeamForSeat(winningPlay.seat);
  const points = plays.reduce((sum, p) => sum + getCardPoints(p.card), 0);

  const topTrumpPlay = plays.find((p) => isTopTrump(p.card, topTrumpMode));
  const queenClubsPlay = plays.find(
    (p) => p.card.suit === 'clubs' && p.card.rank === 'Q'
  );

  let caughtQueenOfClubs = false;
  let caughtQueenTeam: Team | null = null;

  if (topTrumpPlay && queenClubsPlay) {
    const topTeam = getTeamForSeat(topTrumpPlay.seat);
    const queenTeam = getTeamForSeat(queenClubsPlay.seat);
    if (topTeam !== queenTeam) {
      caughtQueenOfClubs = true;
      caughtQueenTeam = queenTeam;
    }
  }

  return {
    plays: [...plays],
    winnerSeat: winningPlay.seat,
    winnerTeam,
    points,
    caughtQueenOfClubs,
    caughtQueenTeam,
  };
}

/**
 * Finds the seat holding the Jack of Clubs (♣J / «трефовый валет»)
 * who ALWAYS chooses the first trump suit on Round 1.
 */
export function findJackOfClubsHolder(hands: Record<Seat, Card[]>): Seat {
  for (const seat of [0, 1, 2, 3] as Seat[]) {
    if (hands[seat].some((c) => c.suit === 'clubs' && c.rank === 'J')) {
      return seat;
    }
  }
  return 0;
}

export function getHandPoints(hand: Card[]): number {
  return hand.reduce((sum, c) => sum + getCardPoints(c), 0);
}

/**
 * Checks if any player's full 8-card hand has <= threshold points (default 13).
 * Used for the low-points redeal rule (auto-skipped in 4 Table Cards / B3).
 */
export function findLowPointsHand(
  hands: Record<Seat, Card[]>,
  threshold = 13
): { seat: Seat; points: number } | null {
  for (const seat of [0, 1, 2, 3] as Seat[]) {
    const hand = hands[seat];
    if (hand.length < 8) continue;
    const pts = getHandPoints(hand);
    if (pts <= threshold) {
      return { seat, points: pts };
    }
  }
  return null;
}

/**
 * Returns the seat holding all 4 Queens (♣Q, ♠Q, ♥Q, ♦Q), or null.
 */
export function findFourQueensHolder(hands: Record<Seat, Card[]>): Seat | null {
  for (const seat of [0, 1, 2, 3] as Seat[]) {
    const queensCount = hands[seat].filter((c) => c.rank === 'Q').length;
    if (queensCount === 4) {
      return seat;
    }
  }
  return null;
}

/**
 * Returns the exact seat whose revealed card won the 4-table-cards (B3) trump decision
 * so the UI can clearly highlight that single winning card.
 */
export function getFourCardsWinningSeat(
  revealed: RevealedTableCard[],
  decidedTrump: Suit,
  topTrumpMode: TopTrumpMode = 'seven'
): Seat | null {
  const matching = revealed.filter(
    (entry) =>
      !isPermanentFaceCard(entry.card, topTrumpMode) &&
      entry.card.suit === decidedTrump
  );
  if (matching.length === 0) return null;

  let best = matching[0];
  let bestStrength = PLAIN_RANK_STRENGTH[best.card.rank];
  for (let i = 1; i < matching.length; i++) {
    const strength = PLAIN_RANK_STRENGTH[matching[i].card.rank];
    if (strength > bestStrength) {
      best = matching[i];
      bestStrength = strength;
    }
  }
  return best.seat;
}

export function decideTrumpFromFourCards(
  revealed: RevealedTableCard[],
  topTrumpMode: TopTrumpMode = 'seven'
): Suit | null {
  const eligible = revealed.filter(
    (entry) => !isPermanentFaceCard(entry.card, topTrumpMode)
  );
  if (eligible.length === 0) {
    return null;
  }

  const counts: Record<Suit, number> = {
    clubs: 0,
    spades: 0,
    hearts: 0,
    diamonds: 0,
  };
  const maxRankBySuit: Record<Suit, number> = {
    clubs: 0,
    spades: 0,
    hearts: 0,
    diamonds: 0,
  };

  for (const { card } of eligible) {
    counts[card.suit] += 1;
    const strength = PLAIN_RANK_STRENGTH[card.rank];
    if (strength > maxRankBySuit[card.suit]) {
      maxRankBySuit[card.suit] = strength;
    }
  }

  let bestSuit: Suit = eligible[0].card.suit;
  for (const suit of SUITS) {
    if (counts[suit] === 0) continue;
    if (counts[suit] > counts[bestSuit]) {
      bestSuit = suit;
    } else if (counts[suit] === counts[bestSuit]) {
      if (maxRankBySuit[suit] > maxRankBySuit[bestSuit]) {
        bestSuit = suit;
      } else if (
        maxRankBySuit[suit] === maxRankBySuit[bestSuit] &&
        PERMANENT_TRUMP_SUIT_STRENGTH[suit] > PERMANENT_TRUMP_SUIT_STRENGTH[bestSuit]
      ) {
        bestSuit = suit;
      }
    }
  }

  return bestSuit;
}

/**
 * Evaluates a completed round under:
 * - `scoringMode`: `'penalty'` (12 = lose) or `'win'` (12 = win)
 * - `shutoutRule`: `'sixPoints'` (+6), `'dryKozel'` (+1 game win, +0 pts), or `'clearOpponentScore'` (reset score to 0)
 * - `eggsRule`: `'carryPlus2'` (+2 bonus next round + Rotten Eggs title) or `'titleOnly'` (Rotten Eggs title only)
 * - `fourQueensFailedTeam`: ordered 4-Queens team failed to take all 8 tricks → loses 4 pts
 * - End-of-game titles: `wonWithTails` (14+), `gameEndTitle`: `'blind'` (12:0 / 14:0 «Слепые») or `'oneEyed'` (12:2 / 14:2 «Одноглазые»)
 */
export function evaluateRoundOutcome(params: {
  roundNumber: number;
  teamAPoints: number;
  teamBPoints: number;
  teamATricks: number;
  teamBTricks: number;
  teamAScore: number;
  teamBScore: number;
  teamAGamesWon: number;
  teamBGamesWon: number;
  pendingEggsBonus: number;
  hadEggsInCurrentGame?: boolean;
  matchScoreLimit: number;
  scoringMode?: ScoringMode;
  shutoutRule?: ShutoutRule;
  eggsRule?: EggsRule;
  even30Rule?: Even30Rule;
  caughtQueenTeam?: Team | null;
  fourQueensFailedTeam?: Team | null;
}): {
  summary: RoundSummary;
  nextTeamAScore: number;
  nextTeamBScore: number;
  nextTeamAGamesWon: number;
  nextTeamBGamesWon: number;
  nextPendingEggsBonus: number;
  nextHadEggsInCurrentGame: boolean;
} {
  const {
    roundNumber,
    teamAPoints,
    teamBPoints,
    teamATricks,
    teamBTricks,
    teamAScore,
    teamBScore,
    teamAGamesWon,
    teamBGamesWon,
    pendingEggsBonus,
    hadEggsInCurrentGame = false,
    matchScoreLimit,
    scoringMode = 'penalty',
    shutoutRule = 'sixPoints',
    eggsRule = 'carryPlus2',
    even30Rule = 'penalty4',
    caughtQueenTeam = null,
    fourQueensFailedTeam = null,
  } = params;

  let reason: RoundEndReason;
  let roundWinnerTeam: Team | null = null;
  let loserTeam: Team | null = null;
  let scoredTeam: Team | null = null;
  let basePoints = 0;
  let eggsApplied = 0;
  let nextPendingEggsBonus = pendingEggsBonus;
  let dryKozelWinner: Team | null = null;
  let clearedScoreTeam: Team | null = null;
  let nextHadEggsInCurrentGame = hadEggsInCurrentGame;

  if (fourQueensFailedTeam) {
    reason = 'fourQueensFailed';
    loserTeam = fourQueensFailedTeam;
    roundWinnerTeam = fourQueensFailedTeam === 'A' ? 'B' : 'A';
    scoredTeam = scoringMode === 'penalty' ? loserTeam : roundWinnerTeam;
    basePoints = 4;
    eggsApplied = pendingEggsBonus;
    nextPendingEggsBonus = 0;
  } else if (caughtQueenTeam) {
    reason = 'queenCaught';
    loserTeam = caughtQueenTeam;
    roundWinnerTeam = caughtQueenTeam === 'A' ? 'B' : 'A';
    scoredTeam = scoringMode === 'penalty' ? loserTeam : roundWinnerTeam;
    basePoints = 4;
    eggsApplied = pendingEggsBonus;
    nextPendingEggsBonus = 0;
  } else if (teamAPoints === 60 && teamBPoints === 60) {
    reason = 'eggs';
    roundWinnerTeam = null;
    loserTeam = null;
    scoredTeam = null;
    basePoints = 0;
    eggsApplied = 0;
    nextPendingEggsBonus =
      eggsRule === 'carryPlus2' ? pendingEggsBonus + 2 : pendingEggsBonus;
    nextHadEggsInCurrentGame = true;
  } else {
    loserTeam = teamAPoints < teamBPoints ? 'A' : 'B';
    roundWinnerTeam = loserTeam === 'A' ? 'B' : 'A';
    const loserPoints = loserTeam === 'A' ? teamAPoints : teamBPoints;
    const loserTricks = loserTeam === 'A' ? teamATricks : teamBTricks;

    const isNoPoints = loserPoints === 0 || loserTricks === 0;
    const isUnder30 =
      even30Rule === 'penalty4' ? loserPoints <= 30 : loserPoints < 30;

    if (isNoPoints && shutoutRule === 'dryKozel') {
      reason = 'dryKozel';
      dryKozelWinner = roundWinnerTeam;
      scoredTeam = null;
      basePoints = 0;
      eggsApplied = 0;
      nextPendingEggsBonus = pendingEggsBonus;
    } else if (isNoPoints && shutoutRule === 'clearOpponentScore') {
      reason = 'clearScore';
      // In win mode, reset the opponent's (loser's) win points to 0;
      // in penalty mode, reset the round winner's accumulated penalty points to 0.
      clearedScoreTeam = scoringMode === 'win' ? loserTeam : roundWinnerTeam;
      scoredTeam = null;
      basePoints = 0;
      eggsApplied = 0;
      nextPendingEggsBonus = 0;
    } else if (isNoPoints) {
      reason = 'shutout';
      scoredTeam = scoringMode === 'penalty' ? loserTeam : roundWinnerTeam;
      basePoints = 6;
      eggsApplied = pendingEggsBonus;
      nextPendingEggsBonus = 0;
    } else if (isUnder30) {
      reason = 'under30';
      scoredTeam = scoringMode === 'penalty' ? loserTeam : roundWinnerTeam;
      basePoints = 4;
      eggsApplied = pendingEggsBonus;
      nextPendingEggsBonus = 0;
    } else {
      reason = 'normal';
      scoredTeam = scoringMode === 'penalty' ? loserTeam : roundWinnerTeam;
      basePoints = 2;
      eggsApplied = pendingEggsBonus;
      nextPendingEggsBonus = 0;
    }
  }

  const scoreAwarded = basePoints + eggsApplied;
  let nextTeamAScore =
    scoredTeam === 'A' ? teamAScore + scoreAwarded : teamAScore;
  let nextTeamBScore =
    scoredTeam === 'B' ? teamBScore + scoreAwarded : teamBScore;

  if (clearedScoreTeam === 'A') {
    nextTeamAScore = 0;
  } else if (clearedScoreTeam === 'B') {
    nextTeamBScore = 0;
  }

  let gameWinner: Team | null = null;
  let decisiveScore = 0;
  let otherScore = 0;
  if (scoringMode === 'penalty') {
    if (nextTeamAScore >= matchScoreLimit) {
      gameWinner = 'B';
      decisiveScore = nextTeamAScore;
      otherScore = nextTeamBScore;
    } else if (nextTeamBScore >= matchScoreLimit) {
      gameWinner = 'A';
      decisiveScore = nextTeamBScore;
      otherScore = nextTeamAScore;
    }
  } else {
    if (nextTeamAScore >= matchScoreLimit) {
      gameWinner = 'A';
      decisiveScore = nextTeamAScore;
      otherScore = nextTeamBScore;
    } else if (nextTeamBScore >= matchScoreLimit) {
      gameWinner = 'B';
      decisiveScore = nextTeamBScore;
      otherScore = nextTeamAScore;
    }
  }

  // Win with tails («с хвостами»): decisive finishing score reaches 14+ points
  const wonWithTails = gameWinner !== null && decisiveScore >= matchScoreLimit + 2;
  // Special shutout titles: 12:0 / 14:0 → «Слепые» (blind), 12:2 / 14:2 → «Одноглазые» (oneEyed)
  const gameEndTitle: GameEndTitle =
    gameWinner !== null
      ? otherScore === 0
        ? 'blind'
        : otherScore === 2
          ? 'oneEyed'
          : null
      : null;
  // Rotten eggs («тухлые яйца»): losing team receives rotten eggs if any 60:60 occurred during this game
  const rottenEggsTeam: Team | null =
    gameWinner !== null && nextHadEggsInCurrentGame
      ? gameWinner === 'A'
        ? 'B'
        : 'A'
      : null;

  let nextTeamAGamesWon = teamAGamesWon;
  let nextTeamBGamesWon = teamBGamesWon;
  if (dryKozelWinner === 'A') nextTeamAGamesWon += 1;
  if (dryKozelWinner === 'B') nextTeamBGamesWon += 1;
  if (gameWinner === 'A') nextTeamAGamesWon += 1;
  if (gameWinner === 'B') nextTeamBGamesWon += 1;

  return {
    summary: {
      roundNumber,
      teamAPoints,
      teamBPoints,
      teamATricks,
      teamBTricks,
      scoringMode,
      reason,
      roundWinnerTeam,
      loserTeam,
      scoredTeam,
      scoreAwarded,
      dryKozelWinner,
      clearedScoreTeam,
      eggsApplied,
      eggsCarriedNext: nextPendingEggsBonus,
      gameWinner,
      wonWithTails,
      gameEndTitle,
      rottenEggsTeam,
    },
    nextTeamAScore,
    nextTeamBScore,
    nextTeamAGamesWon,
    nextTeamBGamesWon,
    nextPendingEggsBonus,
    nextHadEggsInCurrentGame,
  };
}
