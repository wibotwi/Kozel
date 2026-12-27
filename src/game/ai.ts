import {
  createDeck,
  getAiDifficultyForSeat,
  getCardPoints,
  getCardTrickPower,
  getCurrentTrickWinner,
  getEffectiveSuit,
  getLegalMoves,
  getTeamForSeat,
  getTopTrumpRank,
  getTrumpPower,
  isPermanentFaceCard,
  isSeatTrumpOwner,
  isTopTrump,
  isTrump,
  PLAIN_RANK_STRENGTH,
  SUITS,
} from './rules';
import {
  AiDifficulty,
  Card,
  GameState,
  Seat,
  Suit,
  TopTrumpMode,
  TrumpRevealStyle,
} from './types';

function isQueenOfClubs(card: Card): boolean {
  return card.suit === 'clubs' && card.rank === 'Q';
}

function hasCardBeenPlayed(
  playedCards: Card[],
  suit: Suit,
  rank: Card['rank']
): boolean {
  return playedCards.some((c) => c.suit === suit && c.rank === rank);
}

/**
 * AI chooses among the allowed trump reveal styles:
 * - Both B2 & B3 allowed: 95.0% Open Top (`openTop`), 2.5% Blind 3 (`blindThree`), 2.5% 4 Table Cards (`fourTableCards`)
 * - If either B2 or B3 is disabled in settings, its 2.5% weight rolls into Open Top (`openTop`).
 */
export function chooseAiTrumpRevealStyle(
  rng: () => number = Math.random,
  allowBlindThree = true,
  allowFourTableCards = true
): TrumpRevealStyle {
  const r = rng();
  if (allowBlindThree && r >= 0.95 && r < 0.975) return 'blindThree';
  if (allowFourTableCards && r >= 0.975) return 'fourTableCards';
  return 'openTop';
}

/**
 * Evaluates a hand (8 cards on Round 1 with ♣J, or 3 blind cards in Style 2)
 * and picks the strongest trump suit.
 */
export function chooseAiSuitFromHand(
  hand: Card[],
  topTrumpMode: TopTrumpMode = 'seven',
  difficulty: AiDifficulty = 'medium',
  rng: () => number = Math.random
): Suit {
  if (difficulty === 'easy' && rng() < 0.35) {
    // Easy AI sometimes picks simply by first non-J/Q card or random suit
    const nonJQ = hand.find((c) => !isPermanentFaceCard(c));
    return nonJQ ? nonJQ.suit : SUITS[Math.floor(rng() * SUITS.length)];
  }

  let bestSuit: Suit = 'clubs';
  let bestScore = -Infinity;

  for (const suit of SUITS) {
    const suitCards = hand.filter(
      (c) =>
        c.suit === suit &&
        !isPermanentFaceCard(c) &&
        !isTopTrump(c, topTrumpMode)
    );
    let score = suitCards.length * 14;
    for (const c of suitCards) {
      score += getCardPoints(c) * 0.9 + PLAIN_RANK_STRENGTH[c.rank] * 1.1;
    }

    // Hard AI values creating a side-suit void or keeping plain Aces outside trump when equal
    if (difficulty === 'hard' && suitCards.length >= 2) {
      const otherAces = hand.filter(
        (c) => c.suit !== suit && c.rank === 'A'
      ).length;
      score += otherAces * 4;
    }

    if (score > bestScore) {
      bestScore = score;
      bestSuit = suit;
    }
  }

  return bestSuit;
}

/**
 * Decides which card an AI receiver sends back when accepting their partner's last trump:
 * Must be a non-trump if available — prefers shedding a 0-point card (especially a singleton to create a void),
 * avoiding giving away Aces or 10s unless forced.
 */
export function chooseAiSwapReturnCard(
  receiverHand: Card[],
  trumpSuit: Suit,
  topTrumpMode: TopTrumpMode
): Card {
  const nonTrumps = receiverHand.filter(
    (c) => !isTrump(c, trumpSuit, topTrumpMode)
  );
  if (nonTrumps.length === 0) {
    // Only if receiver's entire hand is trumps: return weakest trump
    return [...receiverHand].sort(
      (a, b) =>
        getTrumpPower(a, trumpSuit, topTrumpMode) -
        getTrumpPower(b, trumpSuit, topTrumpMode)
    )[0];
  }

  return [...nonTrumps].sort((a, b) => {
    const ptDiff = getCardPoints(a) - getCardPoints(b);
    if (ptDiff !== 0) return ptDiff;
    return PLAIN_RANK_STRENGTH[a.rank] - PLAIN_RANK_STRENGTH[b.rank];
  })[0];
}

/**
 * Decides whether an AI pair (Team B, or AI partner deciding on an offer) executes a last-trump swap.
 * Generally advantageous when giver's sole trump is weak/medium and receiver has trumps to consolidate.
 */
export function shouldAiExecuteLastTrumpSwap(
  giverHand: Card[],
  receiverHand: Card[],
  offeredTrump: Card,
  trumpSuit: Suit,
  topTrumpMode: TopTrumpMode
): boolean {
  const receiverTrumps = receiverHand.filter((c) =>
    isTrump(c, trumpSuit, topTrumpMode)
  );
  // If receiver already has 0 trumps and giver's single trump is weak, still fine or skip
  if (receiverTrumps.length === 0 && giverHand.length === 8) {
    return false;
  }
  // Never blindly give away top trump (♣7/♣6) unless receiver has 3+ trumps
  if (isTopTrump(offeredTrump, topTrumpMode) && receiverTrumps.length < 3) {
    return false;
  }
  return true;
}

/**
 * Chooses a legal card for an AI seat respecting `state.settings.aiDifficulty`.
 */
export function chooseAiCard(
  state: GameState,
  seat: Seat,
  rng: () => number = Math.random
): Card {
  const hand = state.hands[seat];
  const trumpSuit = state.trumpSuit;
  const topMode = state.roundTopTrumpMode;
  const canLeadTrump = isSeatTrumpOwner(seat, state.trumpChooserSeat);
  const legal = getLegalMoves(
    hand,
    state.currentTrick,
    trumpSuit,
    topMode,
    canLeadTrump
  );

  if (legal.length === 1) {
    return legal[0];
  }

  const difficulty = getAiDifficultyForSeat(state.settings, seat);
  if (difficulty === 'easy') {
    return chooseEasyCard(state, seat, legal, rng);
  }
  if (difficulty === 'hard') {
    return chooseHardCard(state, seat, legal);
  }
  return chooseMediumCard(state, seat, legal);
}

/**
 * EASY AI: Legal, relaxed opponent — occasionally makes suboptimal discards or
 * forgets to fatten/protect ♣Q so beginners have a friendly match.
 */
function chooseEasyCard(
  state: GameState,
  seat: Seat,
  legal: Card[],
  rng: () => number
): Card {
  const trumpSuit = state.trumpSuit;
  const topMode = state.roundTopTrumpMode;

  // 35% chance to just play a random legal card
  if (rng() < 0.35) {
    return legal[Math.floor(rng() * legal.length)];
  }

  if (state.currentTrick.length === 0) {
    // Lead lowest plain card or random legal
    const plain = legal.filter((c) => !isTrump(c, trumpSuit, topMode));
    if (plain.length > 0) {
      return [...plain].sort((a, b) => getCardPoints(a) - getCardPoints(b))[0];
    }
    return [...legal].sort(
      (a, b) =>
        getTrumpPower(a, trumpSuit, topMode) -
        getTrumpPower(b, trumpSuit, topMode)
    )[0];
  }

  const ledSuit = getEffectiveSuit(state.currentTrick[0].card, trumpSuit, topMode);
  const currentBest = getCurrentTrickWinner(state.currentTrick, trumpSuit, topMode);
  const currentBestPower = getCardTrickPower(
    currentBest.card,
    ledSuit,
    trumpSuit,
    topMode
  );
  const partnerWinning =
    getTeamForSeat(currentBest.seat) === getTeamForSeat(seat);

  if (!partnerWinning) {
    const winners = legal
      .filter(
        (c) => getCardTrickPower(c, ledSuit, trumpSuit, topMode) > currentBestPower
      )
      .sort(
        (a, b) =>
          getCardTrickPower(a, ledSuit, trumpSuit, topMode) -
          getCardTrickPower(b, ledSuit, trumpSuit, topMode)
      );
    if (winners.length > 0) {
      return winners[0];
    }
  }

  // Discard lowest point card
  return [...legal].sort((a, b) => getCardPoints(a) - getCardPoints(b))[0];
}

/**
 * MEDIUM AI: Partnership-aware Kozel player (fattens partner, hunts ♣Q with top trump,
 * protects ♣Q when top trump is unseen, cashes plain Aces).
 */
function chooseMediumCard(
  state: GameState,
  seat: Seat,
  legal: Card[]
): Card {
  const hand = state.hands[seat];
  const trumpSuit = state.trumpSuit;
  const topMode = state.roundTopTrumpMode;
  const topRank = getTopTrumpRank(topMode);
  const myTeam = getTeamForSeat(seat);

  const topTrumpStillOut =
    !hasCardBeenPlayed(state.playedCards, 'clubs', topRank) &&
    !hand.some((c) => isTopTrump(c, topMode));
  const queenClubsStillOut =
    !hasCardBeenPlayed(state.playedCards, 'clubs', 'Q') &&
    !hand.some((c) => isQueenOfClubs(c));

  if (state.currentTrick.length === 0) {
    return chooseMediumLead(
      legal,
      trumpSuit,
      topMode,
      topTrumpStillOut,
      queenClubsStillOut,
      state.settings.catchQueenOfClubsRule
    );
  }

  const ledSuit = getEffectiveSuit(state.currentTrick[0].card, trumpSuit, topMode);
  const currentBest = getCurrentTrickWinner(state.currentTrick, trumpSuit, topMode);
  const currentBestPower = getCardTrickPower(
    currentBest.card,
    ledSuit,
    trumpSuit,
    topMode
  );
  const partnerIsWinning = getTeamForSeat(currentBest.seat) === myTeam;
  const isLastToAct = state.currentTrick.length === 3;
  const trickPoints = state.currentTrick.reduce(
    (sum, p) => sum + getCardPoints(p.card),
    0
  );

  // Strike: catch opposing ♣Q with top trump (♣7 / ♣6) immediately!
  if (state.settings.catchQueenOfClubsRule) {
    const oppPlayedQueenClubs = state.currentTrick.some(
      (p) => isQueenOfClubs(p.card) && getTeamForSeat(p.seat) !== myTeam
    );
    const topCard = legal.find((c) => isTopTrump(c, topMode));
    if (oppPlayedQueenClubs && topCard) {
      return topCard;
    }
  }

  const winningMoves = legal
    .filter(
      (c) => getCardTrickPower(c, ledSuit, trumpSuit, topMode) > currentBestPower
    )
    .sort(
      (a, b) =>
        getCardTrickPower(a, ledSuit, trumpSuit, topMode) -
        getCardTrickPower(b, ledSuit, trumpSuit, topMode)
    );

  if (partnerIsWinning) {
    const partnerStrong =
      isLastToAct ||
      currentBestPower >= 170 ||
      (ledSuit !== 'trump' && currentBest.card.rank === 'A');

    if (partnerStrong) {
      const safeCards =
        !isLastToAct && state.settings.catchQueenOfClubsRule && topTrumpStillOut
          ? legal.filter((c) => !isQueenOfClubs(c))
          : legal;
      const pool = safeCards.length > 0 ? safeCards : legal;

      const nonTrumps = pool.filter((c) => !isTrump(c, trumpSuit, topMode));
      if (nonTrumps.length > 0) {
        return [...nonTrumps].sort((a, b) => {
          const aScore = getCardPoints(a) - (a.rank === 'A' && !isLastToAct ? 2 : 0);
          const bScore = getCardPoints(b) - (b.rank === 'A' && !isLastToAct ? 2 : 0);
          return bScore - aScore;
        })[0];
      }

      return [...pool].sort(
        (a, b) =>
          getTrumpPower(a, trumpSuit, topMode) -
          getTrumpPower(b, trumpSuit, topMode)
      )[0];
    }
  }

  if (winningMoves.length > 0) {
    const safeWinners =
      !isLastToAct && state.settings.catchQueenOfClubsRule && topTrumpStillOut
        ? winningMoves.filter((c) => !isQueenOfClubs(c))
        : winningMoves;
    const candidates = safeWinners.length > 0 ? safeWinners : winningMoves;

    const cheapestWinner = candidates[0];
    const cheapestIsHighTrump =
      getTrumpPower(cheapestWinner, trumpSuit, topMode) >= 80;

    const shouldWin =
      !partnerIsWinning &&
      (trickPoints >= 10 ||
        !cheapestIsHighTrump ||
        isLastToAct ||
        (trickPoints >= 4 &&
          getTrumpPower(cheapestWinner, trumpSuit, topMode) < 95));

    if (shouldWin) {
      const plainWinners = candidates.filter(
        (c) => !isTrump(c, trumpSuit, topMode)
      );
      if (isLastToAct && plainWinners.length > 0) {
        return [...plainWinners].sort(
          (a, b) => getCardPoints(b) - getCardPoints(a)
        )[0];
      }
      if (
        isTopTrump(cheapestWinner, topMode) &&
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

  return chooseDiscard(
    legal,
    trumpSuit,
    topMode,
    topTrumpStillOut,
    state.settings.catchQueenOfClubsRule
  );
}

/**
 * HARD AI: Full card-counting Kozel player.
 * Tracks every unseen trump and plain card to identify master cards, strip enemy trumps,
 * create ruffs via singleton leads, and optimize 3rd/4th-seat point swings.
 */
function chooseHardCard(
  state: GameState,
  seat: Seat,
  legal: Card[]
): Card {
  const hand = state.hands[seat];
  const trumpSuit = state.trumpSuit;
  const topMode = state.roundTopTrumpMode;
  const topRank = getTopTrumpRank(topMode);
  const myTeam = getTeamForSeat(seat);

  const seenIds = new Set<string>([
    ...state.playedCards.map((c) => c.id),
    ...hand.map((c) => c.id),
  ]);
  const unseenCards = createDeck(topMode).filter((c) => !seenIds.has(c.id));
  const unseenTrumps = unseenCards.filter((c) => isTrump(c, trumpSuit, topMode));
  const highestUnseenTrumpPower = unseenTrumps.reduce(
    (max, c) => Math.max(max, getTrumpPower(c, trumpSuit, topMode)),
    0
  );

  const topTrumpStillOut =
    !hasCardBeenPlayed(state.playedCards, 'clubs', topRank) &&
    !hand.some((c) => isTopTrump(c, topMode));
  const queenClubsStillOut =
    !hasCardBeenPlayed(state.playedCards, 'clubs', 'Q') &&
    !hand.some((c) => isQueenOfClubs(c));

  // Leading on Hard
  if (state.currentTrick.length === 0) {
    const plainCards = legal.filter((c) => !isTrump(c, trumpSuit, topMode));
    const trumpCards = legal.filter((c) => isTrump(c, trumpSuit, topMode));

    // 1. If opponents still hold trumps and we have multiple master trumps, bleed trumps!
    const masterTrumps = trumpCards.filter(
      (c) =>
        getTrumpPower(c, trumpSuit, topMode) > highestUnseenTrumpPower &&
        !(
          state.settings.catchQueenOfClubsRule &&
          queenClubsStillOut &&
          isTopTrump(c, topMode)
        )
    );
    if (
      unseenTrumps.length > 0 &&
      trumpCards.length >= 3 &&
      masterTrumps.length >= 1
    ) {
      return masterTrumps[0];
    }

    // 2. If NO unseen trumps remain, cash guaranteed highest plain cards (Aces, then 10s when Ace is gone)!
    if (unseenTrumps.length === 0 && plainCards.length > 0) {
      const guaranteedWinners = plainCards.filter((c) => {
        const higherUnseen = unseenCards.some(
          (u) =>
            !isTrump(u, trumpSuit, topMode) &&
            u.suit === c.suit &&
            PLAIN_RANK_STRENGTH[u.rank] > PLAIN_RANK_STRENGTH[c.rank]
        );
        return !higherUnseen;
      });
      if (guaranteedWinners.length > 0) {
        return [...guaranteedWinners].sort(
          (a, b) => getCardPoints(b) - getCardPoints(a)
        )[0];
      }
    }

    // 3. Cash plain Aces in suits where many plain cards remain unseen (less likely to be ruffed)
    const plainAces = plainCards.filter((c) => c.rank === 'A');
    if (plainAces.length > 0) {
      return [...plainAces].sort((a, b) => {
        const aUnseen = unseenCards.filter(
          (u) => !isTrump(u, trumpSuit, topMode) && u.suit === a.suit
        ).length;
        const bUnseen = unseenCards.filter(
          (u) => !isTrump(u, trumpSuit, topMode) && u.suit === b.suit
        ).length;
        return bUnseen - aUnseen;
      })[0];
    }

    // 4. Lead a 0-point singleton plain card to create a void for trumping later!
    if (plainCards.length > 0 && trumpCards.length >= 2) {
      const countsBySuit: Partial<Record<Suit, Card[]>> = {};
      for (const c of plainCards) {
        countsBySuit[c.suit] = [...(countsBySuit[c.suit] ?? []), c];
      }
      const zeroSingletons = plainCards.filter(
        (c) => getCardPoints(c) === 0 && (countsBySuit[c.suit]?.length ?? 0) === 1
      );
      if (zeroSingletons.length > 0) {
        return zeroSingletons[0];
      }
    }

    return chooseMediumLead(
      legal,
      trumpSuit,
      topMode,
      topTrumpStillOut,
      queenClubsStillOut,
      state.settings.catchQueenOfClubsRule
    );
  }

  // Following on Hard
  const ledSuit = getEffectiveSuit(state.currentTrick[0].card, trumpSuit, topMode);
  const currentBest = getCurrentTrickWinner(state.currentTrick, trumpSuit, topMode);
  const currentBestPower = getCardTrickPower(
    currentBest.card,
    ledSuit,
    trumpSuit,
    topMode
  );
  const partnerIsWinning = getTeamForSeat(currentBest.seat) === myTeam;
  const isLastToAct = state.currentTrick.length === 3;
  const trickPoints = state.currentTrick.reduce(
    (sum, p) => sum + getCardPoints(p.card),
    0
  );

  // Immediate ♣Q hunt with ♣7/♣6
  if (state.settings.catchQueenOfClubsRule) {
    const oppPlayedQueenClubs = state.currentTrick.some(
      (p) => isQueenOfClubs(p.card) && getTeamForSeat(p.seat) !== myTeam
    );
    const topCard = legal.find((c) => isTopTrump(c, topMode));
    if (oppPlayedQueenClubs && topCard) {
      return topCard;
    }
  }

  // Check if currentBest is mathematically unbeatable by anyone left to act
  const currentBestIsMaster =
    isLastToAct ||
    (isTrump(currentBest.card, trumpSuit, topMode) &&
      getTrumpPower(currentBest.card, trumpSuit, topMode) >
        highestUnseenTrumpPower) ||
    (!isTrump(currentBest.card, trumpSuit, topMode) &&
      unseenTrumps.length === 0 &&
      !unseenCards.some(
        (u) =>
          !isTrump(u, trumpSuit, topMode) &&
          u.suit === currentBest.card.suit &&
          PLAIN_RANK_STRENGTH[u.rank] > PLAIN_RANK_STRENGTH[currentBest.card.rank]
      ));

  if (partnerIsWinning && currentBestIsMaster) {
    // Guaranteed partner trick -> maximally fatten with 10/A/K (or even high-point low trump if forced)
    const safePool =
      !isLastToAct && state.settings.catchQueenOfClubsRule && topTrumpStillOut
        ? legal.filter((c) => !isQueenOfClubs(c))
        : legal;
    const pool = safePool.length > 0 ? safePool : legal;
    const nonTrumps = pool.filter((c) => !isTrump(c, trumpSuit, topMode));
    if (nonTrumps.length > 0) {
      return [...nonTrumps].sort((a, b) => getCardPoints(b) - getCardPoints(a))[0];
    }
    // If forced to follow trump into partner's master trick, feed ♣A or ♣10 (11/10 pts) if available!
    return [...pool].sort((a, b) => {
      const ptDiff = getCardPoints(b) - getCardPoints(a);
      if (ptDiff !== 0) return ptDiff;
      return (
        getTrumpPower(a, trumpSuit, topMode) -
        getTrumpPower(b, trumpSuit, topMode)
      );
    })[0];
  }

  // If 4th to act and opponent wins a juicy trick (or any trick with >= 6 pts), win with highest-point safe card
  const winningMoves = legal
    .filter(
      (c) => getCardTrickPower(c, ledSuit, trumpSuit, topMode) > currentBestPower
    )
    .sort(
      (a, b) =>
        getCardTrickPower(a, ledSuit, trumpSuit, topMode) -
        getCardTrickPower(b, ledSuit, trumpSuit, topMode)
    );

  if (!partnerIsWinning && winningMoves.length > 0) {
    const safeWinners =
      !isLastToAct && state.settings.catchQueenOfClubsRule && topTrumpStillOut
        ? winningMoves.filter((c) => !isQueenOfClubs(c))
        : winningMoves;
    const candidates = safeWinners.length > 0 ? safeWinners : winningMoves;

    if (isLastToAct) {
      // If we can win cheaply with a plain card or trump carrying points (e.g. trump A/10), maximize points!
      if (trickPoints >= 2 || candidates.some((c) => !isTrump(c, trumpSuit, topMode))) {
        const nonTop = candidates.filter(
          (c) =>
            !(
              isTopTrump(c, topMode) &&
              queenClubsStillOut &&
              state.settings.catchQueenOfClubsRule &&
              trickPoints < 14
            )
        );
        const pickFrom = nonTop.length > 0 ? nonTop : candidates;
        // Prefer winning with non-trump highest points, else lowest-power trump with high points (like trump A/10)
        const plainW = pickFrom.filter((c) => !isTrump(c, trumpSuit, topMode));
        if (plainW.length > 0) {
          return [...plainW].sort((a, b) => getCardPoints(b) - getCardPoints(a))[0];
        }
        return pickFrom[0];
      }
    } else if (trickPoints >= 8) {
      // Mid-trick with lots of points on table: take with a strong card (master trump if available)
      const masterWinner = candidates.find(
        (c) =>
          isTrump(c, trumpSuit, topMode) &&
          getTrumpPower(c, trumpSuit, topMode) > highestUnseenTrumpPower &&
          !(
            isTopTrump(c, topMode) &&
            queenClubsStillOut &&
            state.settings.catchQueenOfClubsRule
          )
      );
      if (masterWinner) return masterWinner;
      return candidates[0];
    }
  }

  return chooseMediumCard(state, seat, legal);
}

function chooseMediumLead(
  legal: Card[],
  trumpSuit: Suit,
  topMode: TopTrumpMode,
  topTrumpStillOut: boolean,
  queenClubsStillOut: boolean,
  catchQueenRule: boolean
): Card {
  const plainCards = legal.filter((c) => !isTrump(c, trumpSuit, topMode));
  const trumpCards = legal.filter((c) => isTrump(c, trumpSuit, topMode));

  const plainAces = plainCards.filter((c) => c.rank === 'A');
  if (plainAces.length > 0) {
    return plainAces[0];
  }

  if (trumpCards.length >= 4) {
    const safeTrumps = trumpCards.filter((c) => {
      if (catchQueenRule && topTrumpStillOut && isQueenOfClubs(c)) return false;
      if (catchQueenRule && queenClubsStillOut && isTopTrump(c, topMode))
        return false;
      return true;
    });
    if (safeTrumps.length > 0) {
      const sorted = [...safeTrumps].sort(
        (a, b) =>
          getTrumpPower(b, trumpSuit, topMode) -
          getTrumpPower(a, trumpSuit, topMode)
      );
      return sorted[Math.floor(sorted.length / 2)];
    }
  }

  if (plainCards.length > 0) {
    const sortedPlain = [...plainCards].sort((a, b) => {
      const aPenalty = a.rank === '10' ? 20 : getCardPoints(a);
      const bPenalty = b.rank === '10' ? 20 : getCardPoints(b);
      return aPenalty - bPenalty;
    });
    return sortedPlain[0];
  }

  const safeTrumps =
    catchQueenRule && topTrumpStillOut
      ? trumpCards.filter((c) => !isQueenOfClubs(c))
      : trumpCards;
  const pool = safeTrumps.length > 0 ? safeTrumps : trumpCards;
  return [...pool].sort(
    (a, b) =>
      getTrumpPower(a, trumpSuit, topMode) -
      getTrumpPower(b, trumpSuit, topMode)
  )[0];
}

function chooseDiscard(
  legal: Card[],
  trumpSuit: Suit,
  topMode: TopTrumpMode,
  topTrumpStillOut: boolean,
  catchQueenRule: boolean
): Card {
  const safe =
    catchQueenRule && topTrumpStillOut
      ? legal.filter((c) => !isQueenOfClubs(c))
      : legal;
  const pool = safe.length > 0 ? safe : legal;

  return [...pool].sort((a, b) => {
    const aTrump = isTrump(a, trumpSuit, topMode) ? 1 : 0;
    const bTrump = isTrump(b, trumpSuit, topMode) ? 1 : 0;
    if (aTrump !== bTrump) return aTrump - bTrump;
    const ptDiff = getCardPoints(a) - getCardPoints(b);
    if (ptDiff !== 0) return ptDiff;
    return (
      getTrumpPower(a, trumpSuit, topMode) -
      getTrumpPower(b, trumpSuit, topMode)
    );
  })[0];
}
