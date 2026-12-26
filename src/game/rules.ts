import {
  Card,
  CompletedTrick,
  EffectiveSuit,
  Even30Rule,
  GameSettings,
  Rank,
  RevealedTableCard,
  RoundEndReason,
  RoundSummary,
  Seat,
  Suit,
  Team,
  TopTrumpMode,
  TrickPlay,
} from './types';

export const SUITS: readonly Suit[] = ['clubs', 'spades', 'hearts', 'diamonds'];
export const BASE_RANKS: readonly Rank[] = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export const DEFAULT_SETTINGS: GameSettings = {
  topTrumpMode: 'seven',
  even30Rule: 'penalty4',
  catchQueenOfClubsRule: true,
  trumpSelectionMode: 'openTopAlways',
  allowSingleTrumpSwap: true,
  matchPenaltyLimit: 12,
  aiDifficulty: 'medium',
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

/**
 * Creates the 32-card Kozel deck:
 * - `seven` mode («Кочерга»): standard 7..A across all 4 suits (♣7 is highest trump)
 * - `six` mode («Шаха»): ♣6 replaces ♣7 so the deck stays 32 cards (8 per player, 120 pts) with ♣6 as highest trump
 */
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
 * Checks whether a card is the supreme top trump:
 * - ♣7 («Кочерга») in `seven` mode
 * - ♣6 («Шаха») in `six` mode
 */
export function isTopTrump(
  card: Card,
  topTrumpMode: TopTrumpMode = 'seven'
): boolean {
  return card.suit === 'clubs' && card.rank === getTopTrumpRank(topTrumpMode);
}

/** Backwards-compatible alias */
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
 * Determines whether a card is a trump under Kozel rules:
 * - Top trump (♣7 Кочерга or ♣6 Шаха) is ALWAYS the highest trump
 * - All four Queens (♣Q > ♠Q > ♥Q > ♦Q)
 * - All four Jacks (♣J > ♠J > ♥J > ♦J)
 * - All remaining cards of the active trumpSuit
 */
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

/**
 * Strict integer power value for trumps (higher = stronger), or 0 for non-trumps.
 * Order (highest to lowest):
 * Top trump ♣7/♣6 (100) > ♣Q (84) > ♠Q (83) > ♥Q (82) > ♦Q (81) >
 * ♣J (74) > ♠J (73) > ♥J (72) > ♦J (71) >
 * trumpSuit A (57) > 10 (56) > K (55) > 9 (54) > 8 (53) > 7 (52)
 */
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

/**
 * Sort a player's hand: trumps on the left (strongest to weakest),
 * followed by plain suits grouped by suit & strength.
 */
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

/**
 * Sort a hand before trump suit is decided (during Round 1 ♣J pick or Style 2 blind 3 cards):
 * Put top trump & Queens/Jacks on left, then group remaining suits.
 */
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
    const aPerm = isTopTrump(a, topTrumpMode) || isPermanentFaceCard(a);
    const bPerm = isTopTrump(b, topTrumpMode) || isPermanentFaceCard(b);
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

/**
 * Cards legal to give back when receiving a partner's last trump:
 * Must return a non-trump card if holding any; only if all cards are trumps may a trump be returned.
 */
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
  topTrumpMode: TopTrumpMode = 'seven'
): Card[] {
  if (currentTrick.length === 0) {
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
  topTrumpMode: TopTrumpMode = 'seven'
): boolean {
  return getLegalMoves(hand, currentTrick, trumpSuit, topTrumpMode).some(
    (c) => c.id === card.id
  );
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
 * who gets to choose the first trump suit at the start of a match.
 */
export function findJackOfClubsHolder(hands: Record<Seat, Card[]>): Seat {
  for (const seat of [0, 1, 2, 3] as Seat[]) {
    if (hands[seat].some((c) => c.suit === 'clubs' && c.rank === 'J')) {
      return seat;
    }
  }
  return 0;
}

export function findLowestTrumpHolder(
  hands: Record<Seat, Card[]>,
  trumpSuit: Suit = 'clubs',
  topTrumpMode: TopTrumpMode = 'seven'
): Seat {
  let lowestSeat: Seat = 0;
  let lowestPower = Number.POSITIVE_INFINITY;

  ([0, 1, 2, 3] as Seat[]).forEach((seat) => {
    for (const card of hands[seat]) {
      const power = getTrumpPower(card, trumpSuit, topTrumpMode);
      if (power > 0 && power < lowestPower) {
        lowestPower = power;
        lowestSeat = seat;
      }
    }
  });
  return lowestSeat;
}

/**
 * Style 3 trump determination from the 4 revealed table cards:
 * - Excludes Queens & Jacks (permanent trumps). If all 4 are J/Q, returns null (redeal).
 * - Suit appearing most frequently among the remaining cards wins.
 * - Tie-breaker: highest plain rank (A > 10 > K > 9 > 8 > 7 > 6), then suit priority (♣ > ♠ > ♥ > ♦).
 */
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
 * Computes classic Kozel round penalty points:
 * - 60:60 ("яйца" / eggs): 0 immediate penalty, +2 bonus carried to next round's loser
 * - Loser took 0 tricks ("всухую"): +6 penalty (+ carried eggs)
 * - Loser under-30 threshold:
 *   - `even30Rule === 'penalty4'`: loserPoints <= 30 → +4 penalty
 *   - `even30Rule === 'penalty2'`: loserPoints < 30 → +4 penalty (exact 30 → +2 penalty)
 * - Otherwise (< 60 pts): +2 penalty (+ carried eggs)
 * - Immediate top trump catches ♣Q: +4 penalty to caught team (+ carried eggs)
 */
export function evaluateRoundOutcome(params: {
  roundNumber: number;
  teamAPoints: number;
  teamBPoints: number;
  teamATricks: number;
  teamBTricks: number;
  teamAPenalty: number;
  teamBPenalty: number;
  pendingEggsBonus: number;
  matchPenaltyLimit: number;
  even30Rule?: Even30Rule;
  caughtQueenTeam?: Team | null;
}): {
  summary: RoundSummary;
  nextTeamAPenalty: number;
  nextTeamBPenalty: number;
  nextPendingEggsBonus: number;
} {
  const {
    roundNumber,
    teamAPoints,
    teamBPoints,
    teamATricks,
    teamBTricks,
    teamAPenalty,
    teamBPenalty,
    pendingEggsBonus,
    matchPenaltyLimit,
    even30Rule = 'penalty4',
    caughtQueenTeam = null,
  } = params;

  let reason: RoundEndReason;
  let loserTeam: Team | null = null;
  let basePenalty = 0;
  let eggsApplied = 0;
  let nextPendingEggsBonus = pendingEggsBonus;

  if (caughtQueenTeam) {
    reason = 'queenCaught';
    loserTeam = caughtQueenTeam;
    basePenalty = 4;
    eggsApplied = pendingEggsBonus;
    nextPendingEggsBonus = 0;
  } else if (teamAPoints === 60 && teamBPoints === 60) {
    reason = 'eggs';
    loserTeam = null;
    basePenalty = 0;
    eggsApplied = 0;
    nextPendingEggsBonus = pendingEggsBonus + 2;
  } else {
    loserTeam = teamAPoints < teamBPoints ? 'A' : 'B';
    const loserPoints = loserTeam === 'A' ? teamAPoints : teamBPoints;
    const loserTricks = loserTeam === 'A' ? teamATricks : teamBTricks;

    const isUnder30 =
      even30Rule === 'penalty4' ? loserPoints <= 30 : loserPoints < 30;

    if (loserTricks === 0) {
      reason = 'shutout';
      basePenalty = 6;
    } else if (isUnder30) {
      reason = 'under30';
      basePenalty = 4;
    } else {
      reason = 'normal';
      basePenalty = 2;
    }
    eggsApplied = pendingEggsBonus;
    nextPendingEggsBonus = 0;
  }

  const totalPenalty = basePenalty + eggsApplied;
  const nextTeamAPenalty =
    loserTeam === 'A' ? teamAPenalty + totalPenalty : teamAPenalty;
  const nextTeamBPenalty =
    loserTeam === 'B' ? teamBPenalty + totalPenalty : teamBPenalty;

  let matchWinner: Team | null = null;
  if (nextTeamAPenalty >= matchPenaltyLimit) {
    matchWinner = 'B';
  } else if (nextTeamBPenalty >= matchPenaltyLimit) {
    matchWinner = 'A';
  }

  return {
    summary: {
      roundNumber,
      teamAPoints,
      teamBPoints,
      teamATricks,
      teamBTricks,
      reason,
      loserTeam,
      penaltyAwarded: totalPenalty,
      eggsApplied,
      eggsCarriedNext: nextPendingEggsBonus,
      matchWinner,
    },
    nextTeamAPenalty,
    nextTeamBPenalty,
    nextPendingEggsBonus,
  };
}
