import {
  Card,
  CompletedTrick,
  EffectiveSuit,
  GameSettings,
  Rank,
  RoundEndReason,
  RoundSummary,
  Seat,
  Suit,
  Team,
  TrickPlay,
} from './types';

export const SUITS: readonly Suit[] = ['clubs', 'spades', 'hearts', 'diamonds'];
export const RANKS: readonly Rank[] = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export const DEFAULT_SETTINGS: GameSettings = {
  catchQueenOfClubsRule: true,
  matchPenaltyLimit: 12,
  trumpSuit: 'clubs',
  aiSpeed: 'normal',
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
};

/** Suit hierarchy for Queens and Jacks (strongest to weakest) */
const PERMANENT_TRUMP_SUIT_STRENGTH: Record<Suit, number> = {
  clubs: 4,
  spades: 3,
  hearts: 2,
  diamonds: 1,
};

/** Non-trump rank strength (highest to lowest: A, 10, K, 9, 8, 7) */
const PLAIN_RANK_STRENGTH: Record<Rank, number> = {
  A: 6,
  '10': 5,
  K: 4,
  '9': 3,
  '8': 2,
  '7': 1,
  Q: 0,
  J: 0,
};

export function createCard(suit: Suit, rank: Rank): Card {
  return { id: `${rank}_${suit}`, suit, rank };
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push(createCard(suit, rank));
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

/**
 * Is this card the "Кочерга / Шамок" (7 of Clubs), the highest trump in classic 8-card Kozel?
 */
export function isKocherga(card: Card): boolean {
  return card.suit === 'clubs' && card.rank === '7';
}

/**
 * Determines whether a card is a trump under Kozel rules:
 * - ♣7 ("кочерга") is always the highest trump
 * - All four Queens (♣Q > ♠Q > ♥Q > ♦Q)
 * - All four Jacks (♣J > ♠J > ♥J > ♦J)
 * - All remaining cards of the active trump suit (default: Clubs)
 */
export function isTrump(card: Card, trumpSuit: Suit = 'clubs'): boolean {
  if (isKocherga(card)) return true;
  if (card.rank === 'Q' || card.rank === 'J') return true;
  return card.suit === trumpSuit;
}

export function getEffectiveSuit(card: Card, trumpSuit: Suit = 'clubs'): EffectiveSuit {
  return isTrump(card, trumpSuit) ? 'trump' : card.suit;
}

/**
 * Returns a strict integer power value for trumps (higher = stronger), or 0 for non-trumps.
 * Classic Clubs-trump order (14 trumps, highest to lowest):
 * ♣7 (100) > ♣Q (84) > ♠Q (83) > ♥Q (82) > ♦Q (81) >
 * ♣J (74) > ♠J (73) > ♥J (72) > ♦J (71) >
 * ♣A (56) > ♣10 (55) > ♣K (54) > ♣9 (53) > ♣8 (52)
 */
export function getTrumpPower(card: Card, trumpSuit: Suit = 'clubs'): number {
  if (!isTrump(card, trumpSuit)) return 0;
  if (isKocherga(card)) return 100;
  if (card.rank === 'Q') return 80 + PERMANENT_TRUMP_SUIT_STRENGTH[card.suit];
  if (card.rank === 'J') return 70 + PERMANENT_TRUMP_SUIT_STRENGTH[card.suit];
  return 50 + PLAIN_RANK_STRENGTH[card.rank];
}

/**
 * Returns strength of a card relative to the led effective suit.
 * Trumps always beat non-trumps; off-suit plain cards score 0.
 */
export function getCardTrickPower(
  card: Card,
  ledEffectiveSuit: EffectiveSuit,
  trumpSuit: Suit = 'clubs'
): number {
  if (isTrump(card, trumpSuit)) {
    return 100 + getTrumpPower(card, trumpSuit);
  }
  if (getEffectiveSuit(card, trumpSuit) === ledEffectiveSuit) {
    return PLAIN_RANK_STRENGTH[card.rank];
  }
  return 0;
}

/**
 * Returns all trump cards ordered from strongest (♣7) to weakest (♣8).
 */
export function getOrderedTrumpCards(trumpSuit: Suit = 'clubs'): Card[] {
  return createDeck()
    .filter((c) => isTrump(c, trumpSuit))
    .sort((a, b) => getTrumpPower(b, trumpSuit) - getTrumpPower(a, trumpSuit));
}

/**
 * Sort a player's hand nicely for display:
 * Trumps grouped on the left (strongest to weakest), followed by plain suits grouped by suit & strength.
 */
export function sortHand(hand: Card[], trumpSuit: Suit = 'clubs'): Card[] {
  const suitOrder: Record<Suit, number> = {
    spades: 1,
    hearts: 2,
    diamonds: 3,
    clubs: 4,
  };
  return [...hand].sort((a, b) => {
    const aTrump = isTrump(a, trumpSuit);
    const bTrump = isTrump(b, trumpSuit);
    if (aTrump && bTrump) {
      return getTrumpPower(b, trumpSuit) - getTrumpPower(a, trumpSuit);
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
 * Legal moves according to Kozel follow-suit rules:
 * - Leading: any card in hand.
 * - Following: must match led effective suit (trump if trump led, or plain suit if plain suit led).
 *   If void in led effective suit, any card may be played.
 */
export function getLegalMoves(
  hand: Card[],
  currentTrick: TrickPlay[],
  trumpSuit: Suit = 'clubs'
): Card[] {
  if (currentTrick.length === 0) {
    return [...hand];
  }
  const ledSuit = getEffectiveSuit(currentTrick[0].card, trumpSuit);
  const matching = hand.filter((c) => getEffectiveSuit(c, trumpSuit) === ledSuit);
  return matching.length > 0 ? matching : [...hand];
}

export function isCardPlayable(
  card: Card,
  hand: Card[],
  currentTrick: TrickPlay[],
  trumpSuit: Suit = 'clubs'
): boolean {
  return getLegalMoves(hand, currentTrick, trumpSuit).some((c) => c.id === card.id);
}

/**
 * Evaluates who is currently winning an in-progress or completed trick.
 */
export function getCurrentTrickWinner(
  trick: TrickPlay[],
  trumpSuit: Suit = 'clubs'
): TrickPlay {
  if (trick.length === 0) {
    throw new Error('Cannot determine winner of an empty trick');
  }
  const ledSuit = getEffectiveSuit(trick[0].card, trumpSuit);
  let best = trick[0];
  let bestPower = getCardTrickPower(best.card, ledSuit, trumpSuit);

  for (let i = 1; i < trick.length; i++) {
    const play = trick[i];
    const power = getCardTrickPower(play.card, ledSuit, trumpSuit);
    if (power > bestPower) {
      best = play;
      bestPower = power;
    }
  }
  return best;
}

/**
 * Resolves a completed 4-card trick, including point sum and checking
 * whether ♣7 ("кочерга") caught an opposing team's ♣Q.
 */
export function resolveTrick(
  plays: TrickPlay[],
  trumpSuit: Suit = 'clubs'
): CompletedTrick {
  if (plays.length !== 4) {
    throw new Error(`Expected 4 cards in a completed trick, got ${plays.length}`);
  }
  const winningPlay = getCurrentTrickWinner(plays, trumpSuit);
  const winnerTeam = getTeamForSeat(winningPlay.seat);
  const points = plays.reduce((sum, p) => sum + getCardPoints(p.card), 0);

  const kochergaPlay = plays.find((p) => isKocherga(p.card));
  const queenClubsPlay = plays.find((p) => p.card.suit === 'clubs' && p.card.rank === 'Q');

  let caughtQueenOfClubs = false;
  let caughtQueenTeam: Team | null = null;

  if (kochergaPlay && queenClubsPlay) {
    const kochergaTeam = getTeamForSeat(kochergaPlay.seat);
    const queenTeam = getTeamForSeat(queenClubsPlay.seat);
    if (kochergaTeam !== queenTeam) {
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
 * Finds the seat holding the lowest trump (♣8 in classic Clubs Kozel) for the very first lead.
 */
export function findLowestTrumpHolder(
  hands: Record<Seat, Card[]>,
  trumpSuit: Suit = 'clubs'
): Seat {
  let lowestSeat: Seat = 0;
  let lowestPower = Number.POSITIVE_INFINITY;

  ([0, 1, 2, 3] as Seat[]).forEach((seat) => {
    for (const card of hands[seat]) {
      const power = getTrumpPower(card, trumpSuit);
      if (power > 0 && power < lowestPower) {
        lowestPower = power;
        lowestSeat = seat;
      }
    }
  });
  return lowestSeat;
}

/**
 * Computes classic Kozel round penalty points:
 * - 60:60 ("яйца" / eggs): 0 immediate penalty, +2 bonus carried to next round's loser
 * - Loser has 31–59 points: +2 penalty (+ carried eggs)
 * - Loser has 1–30 points ("меньше 30"): +4 penalty (+ carried eggs)
 * - Loser took 0 tricks ("сухая"): +6 penalty (+ carried eggs)
 * - Immediate ♣7 catches ♣Q: +4 penalty to the caught team (+ carried eggs)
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

    if (loserTricks === 0) {
      reason = 'shutout';
      basePenalty = 6;
    } else if (loserPoints <= 30) {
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
