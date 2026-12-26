import {
  getCardPoints,
  getCardTrickPower,
  getCurrentTrickWinner,
  getEffectiveSuit,
  getLegalMoves,
  getTeamForSeat,
  getTrumpPower,
  isKocherga,
  isTrump,
} from './rules';
import { Card, GameState, Seat, Suit } from './types';

function isQueenOfClubs(card: Card): boolean {
  return card.suit === 'clubs' && card.rank === 'Q';
}

function hasCardBeenPlayed(playedCards: Card[], suit: Suit, rank: Card['rank']): boolean {
  return playedCards.some((c) => c.suit === suit && c.rank === rank);
}

/**
 * Chooses a tactically sound Kozel card for an AI seat:
 * - Respects legal follow-suit rules
 * - Avoids trumping or overtaking a winning partner; instead fattens ("мажет") valuable points when safe
 * - Actively hunts opponent's ♣Q with ♣7 when the rule is enabled
 * - Protects own ♣Q while ♣7 is still unseen and likely held by opponents
 * - Leads plain Aces early, draws trumps when strong in trumps
 */
export function chooseAiCard(state: GameState, seat: Seat): Card {
  const hand = state.hands[seat];
  const trumpSuit = state.trumpSuit;
  const legal = getLegalMoves(hand, state.currentTrick, trumpSuit);

  if (legal.length === 1) {
    return legal[0];
  }

  const myTeam = getTeamForSeat(seat);
  const kochergaStillOut =
    !hasCardBeenPlayed(state.playedCards, 'clubs', '7') &&
    !hand.some((c) => isKocherga(c));
  const queenClubsStillOut =
    !hasCardBeenPlayed(state.playedCards, 'clubs', 'Q') &&
    !hand.some((c) => isQueenOfClubs(c));

  // Case 1: Leading a trick
  if (state.currentTrick.length === 0) {
    return chooseLeadCard(legal, trumpSuit, kochergaStillOut, queenClubsStillOut, state.settings.catchQueenOfClubsRule);
  }

  // Case 2: Following in an in-progress trick
  const ledSuit = getEffectiveSuit(state.currentTrick[0].card, trumpSuit);
  const currentBest = getCurrentTrickWinner(state.currentTrick, trumpSuit);
  const currentBestPower = getCardTrickPower(currentBest.card, ledSuit, trumpSuit);
  const partnerIsWinning = getTeamForSeat(currentBest.seat) === myTeam;
  const isLastToAct = state.currentTrick.length === 3;
  const trickPoints = state.currentTrick.reduce((sum, p) => sum + getCardPoints(p.card), 0);

  // Special tactical strike: if opponent played ♣Q and we hold ♣7, catch it immediately!
  if (state.settings.catchQueenOfClubsRule) {
    const oppPlayedQueenClubs = state.currentTrick.some(
      (p) => isQueenOfClubs(p.card) && getTeamForSeat(p.seat) !== myTeam
    );
    const kocherga = legal.find((c) => isKocherga(c));
    if (oppPlayedQueenClubs && kocherga) {
      return kocherga;
    }
  }

  const winningMoves = legal
    .filter((c) => getCardTrickPower(c, ledSuit, trumpSuit) > currentBestPower)
    .sort((a, b) => getCardTrickPower(a, ledSuit, trumpSuit) - getCardTrickPower(b, ledSuit, trumpSuit));

  // Subcase 2a: Partner is currently winning
  if (partnerIsWinning) {
    // Determine if partner's lead is very likely safe to hold
    const partnerStrong =
      isLastToAct ||
      currentBestPower >= 170 || // Jack or higher trump
      (ledSuit !== 'trump' && currentBest.card.rank === 'A');

    if (partnerStrong) {
      // Never risk ♣Q if ♣7 is still out and we are NOT last to act
      const safeCards =
        !isLastToAct && state.settings.catchQueenOfClubsRule && kochergaStillOut
          ? legal.filter((c) => !isQueenOfClubs(c))
          : legal;
      const pool = safeCards.length > 0 ? safeCards : legal;

      // Fatten ("мазать") with non-trump high-point cards (10, A, K) if we are off-suit or following plain suit
      const nonTrumps = pool.filter((c) => !isTrump(c, trumpSuit));
      if (nonTrumps.length > 0) {
        return [...nonTrumps].sort((a, b) => {
          // Prefer giving 10s (10 pts) or Aces (11 pts) when safe; avoid throwing away Ace if not last unless off-suit
          const aScore = getCardPoints(a) - (a.rank === 'A' && !isLastToAct ? 2 : 0);
          const bScore = getCardPoints(b) - (b.rank === 'A' && !isLastToAct ? 2 : 0);
          return bScore - aScore;
        })[0];
      }

      // If forced to play trump while partner wins, shed lowest-power trump (avoid ♣7 and ♣Q)
      return [...pool].sort(
        (a, b) => getTrumpPower(a, trumpSuit) - getTrumpPower(b, trumpSuit)
      )[0];
    }
  }

  // Subcase 2b: Opponent is winning (or partner's card is weak & vulnerable)
  if (winningMoves.length > 0) {
    // Filter out risky ♣Q if ♣7 is still out and opponent acts after us
    const safeWinners =
      !isLastToAct && state.settings.catchQueenOfClubsRule && kochergaStillOut
        ? winningMoves.filter((c) => !isQueenOfClubs(c))
        : winningMoves;

    const candidates = safeWinners.length > 0 ? safeWinners : winningMoves;

    // Decide if the trick is worth spending a high trump on
    const cheapestWinner = candidates[0];
    const cheapestIsHighTrump = getTrumpPower(cheapestWinner, trumpSuit) >= 80; // Queen or ♣7

    const shouldWin =
      !partnerIsWinning &&
      (trickPoints >= 10 ||
        !cheapestIsHighTrump ||
        isLastToAct ||
        (trickPoints >= 4 && getTrumpPower(cheapestWinner, trumpSuit) < 95));

    if (shouldWin) {
      // If we are last to act and have multiple winning plain cards (e.g., A and 10), win with the highest-point winner!
      const plainWinners = candidates.filter((c) => !isTrump(c, trumpSuit));
      if (isLastToAct && plainWinners.length > 0) {
        return [...plainWinners].sort((a, b) => getCardPoints(b) - getCardPoints(a))[0];
      }
      // Avoid wasting ♣7 on a low-value trick if ♣Q is still out
      if (
        isKocherga(cheapestWinner) &&
        queenClubsStillOut &&
        state.settings.catchQueenOfClubsRule &&
        trickPoints < 15 &&
        candidates.length > 1
      ) {
        return candidates[1];
      }
      return cheapestWinner;
    }
  }

  // Subcase 2c: Cannot win (or intentionally ducking) -> discard lowest point, lowest strength card
  return chooseDiscard(legal, trumpSuit, kochergaStillOut, state.settings.catchQueenOfClubsRule);
}

function chooseLeadCard(
  legal: Card[],
  trumpSuit: Suit,
  kochergaStillOut: boolean,
  queenClubsStillOut: boolean,
  catchQueenRule: boolean
): Card {
  const plainCards = legal.filter((c) => !isTrump(c, trumpSuit));
  const trumpCards = legal.filter((c) => isTrump(c, trumpSuit));

  // 1. Cash plain Aces early
  const plainAces = plainCards.filter((c) => c.rank === 'A');
  if (plainAces.length > 0) {
    return plainAces[0];
  }

  // 2. If holding many trumps (4+), lead a medium trump to bleed enemy trumps
  if (trumpCards.length >= 4) {
    const safeTrumps = trumpCards.filter((c) => {
      if (catchQueenRule && kochergaStillOut && isQueenOfClubs(c)) return false;
      if (catchQueenRule && queenClubsStillOut && isKocherga(c)) return false;
      return true;
    });
    if (safeTrumps.length > 0) {
      const sorted = [...safeTrumps].sort(
        (a, b) => getTrumpPower(b, trumpSuit) - getTrumpPower(a, trumpSuit)
      );
      return sorted[Math.floor(sorted.length / 2)];
    }
  }

  // 3. Lead a low-value plain card (7/8/9/K, avoid bare 10)
  if (plainCards.length > 0) {
    const sortedPlain = [...plainCards].sort((a, b) => {
      const aPenalty = a.rank === '10' ? 20 : getCardPoints(a);
      const bPenalty = b.rank === '10' ? 20 : getCardPoints(b);
      return aPenalty - bPenalty;
    });
    return sortedPlain[0];
  }

  // 4. Only trumps remain: avoid leading ♣Q into unseen ♣7 if possible
  const safeTrumps =
    catchQueenRule && kochergaStillOut
      ? trumpCards.filter((c) => !isQueenOfClubs(c))
      : trumpCards;
  const pool = safeTrumps.length > 0 ? safeTrumps : trumpCards;
  return [...pool].sort(
    (a, b) => getTrumpPower(a, trumpSuit) - getTrumpPower(b, trumpSuit)
  )[0];
}

function chooseDiscard(
  legal: Card[],
  trumpSuit: Suit,
  kochergaStillOut: boolean,
  catchQueenRule: boolean
): Card {
  const safe =
    catchQueenRule && kochergaStillOut
      ? legal.filter((c) => !isQueenOfClubs(c))
      : legal;
  const pool = safe.length > 0 ? safe : legal;

  return [...pool].sort((a, b) => {
    const aTrump = isTrump(a, trumpSuit) ? 1 : 0;
    const bTrump = isTrump(b, trumpSuit) ? 1 : 0;
    // Prefer discarding non-trumps over trumps
    if (aTrump !== bTrump) return aTrump - bTrump;
    // Prefer discarding 0-point cards first
    const ptDiff = getCardPoints(a) - getCardPoints(b);
    if (ptDiff !== 0) return ptDiff;
    // Then weakest power
    return getTrumpPower(a, trumpSuit) - getTrumpPower(b, trumpSuit);
  })[0];
}
