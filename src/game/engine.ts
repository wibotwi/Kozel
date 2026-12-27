import {
  chooseAiSwapReturnCard,
  shouldAiExecuteLastTrumpSwap,
} from './ai';
import {
  convertCardTopTrumpMode,
  createDeck,
  decideTrumpFromFourCards,
  DEFAULT_SETTINGS,
  evaluateRoundOutcome,
  findFourQueensHolder,
  findJackOfClubsHolder,
  findLowPointsHand,
  getAllowedRevealStyles,
  getImmediateReshuffleReason,
  getLegalSwapReturnCards,
  getNextSeat,
  getPartnerSeat,
  getTeamForSeat,
  getTrumpCardsInHand,
  isCardPlayable,
  isPermanentFaceCard,
  isSeatTrumpOwner,
  isTopTrump,
  resolveTrick,
  shuffleDeck,
  sortHand,
  sortHandPreTrump,
} from './rules';
import {
  Card,
  GameSettings,
  GameState,
  RevealedTableCard,
  Seat,
  Suit,
  Team,
  TrumpRevealState,
  TrumpRevealStyle,
} from './types';

function emptyHands(): Record<Seat, Card[]> {
  return { 0: [], 1: [], 2: [], 3: [] };
}

function dealPreTrumpHands(
  topTrumpMode: GameSettings['topTrumpMode'],
  rng: () => number = Math.random
): Record<Seat, Card[]> {
  const deck = shuffleDeck(createDeck(topTrumpMode), rng);
  return {
    0: sortHandPreTrump(deck.slice(0, 8), topTrumpMode),
    1: sortHandPreTrump(deck.slice(8, 16), topTrumpMode),
    2: sortHandPreTrump(deck.slice(16, 24), topTrumpMode),
    3: sortHandPreTrump(deck.slice(24, 32), topTrumpMode),
  };
}

function shouldAiOrderFourQueens(
  hand: Card[],
  trumpSuit: Suit,
  topTrumpMode: GameSettings['topTrumpMode']
): boolean {
  const trumps = getTrumpCardsInHand(hand, trumpSuit, topTrumpMode);
  const hasTop = trumps.some((c) => isTopTrump(c, topTrumpMode));
  return (hasTop && trumps.length >= 6) || trumps.length >= 7;
}

/**
 * Starts a brand-new session (resets game wins to 0:0) or a fresh game within an existing session.
 * Round 1 ALWAYS deals all 32 cards and lets whoever holds ♣J («трефовый валет») choose the first trump!
 */
export function createNewMatch(
  settings: Partial<GameSettings> = {},
  rng: () => number = Math.random,
  carrySession?: {
    teamAGamesWon: number;
    teamBGamesWon: number;
    totalRoundsPlayed: number;
  }
): GameState {
  const mergedSettings: GameSettings = {
    ...DEFAULT_SETTINGS,
    ...settings,
    aiSeatDifficulties: {
      ...DEFAULT_SETTINGS.aiSeatDifficulties,
      ...(settings.aiSeatDifficulties ?? {}),
    },
  };
  const hands = dealPreTrumpHands(mergedSettings.topTrumpMode, rng);
  const jackHolder = findJackOfClubsHolder(hands);

  const baseState: GameState = {
    phase: 'chooseFirstTrump',
    roundNumber: 1,
    totalRoundsPlayed: carrySession?.totalRoundsPlayed ?? 0,
    trumpSuit: 'clubs',
    roundTopTrumpMode: mergedSettings.topTrumpMode,
    trumpChooserSeat: jackHolder,
    trumpReveal: null,
    dealCheck: null,
    orderedFourQueensTeam: null,
    trumpSwap: null,
    lastRevealStyle: null,
    hands,
    currentTrick: [],
    currentTurn: jackHolder,
    trickLeader: jackHolder,
    lastCompletedTrick: null,
    playedCards: [],
    teamARoundPoints: 0,
    teamBRoundPoints: 0,
    teamATricks: 0,
    teamBTricks: 0,
    teamAScore: 0,
    teamBScore: 0,
    teamAGamesWon: carrySession?.teamAGamesWon ?? 0,
    teamBGamesWon: carrySession?.teamBGamesWon ?? 0,
    pendingEggsBonus: 0,
    hadEggsInCurrentGame: false,
    lastRoundWinnerTeam: null,
    lastRoundSummary: null,
    settings: mergedSettings,
  };

  if (mergedSettings.redealUnder13Points) {
    const low = findLowPointsHand(hands, 13);
    if (low) {
      return {
        ...baseState,
        phase: 'dealCheck',
        dealCheck: {
          kind: 'lowPointsRedeal',
          seat: low.seat,
          handPoints: low.points,
          beforeFirstTrump: true,
        },
      };
    }
  }

  return baseState;
}

/**
 * Called during Round 1 (`chooseFirstTrump`) when the ♣J holder selects the trump suit.
 */
export function selectFirstTrump(state: GameState, suit: Suit): GameState {
  if (state.phase !== 'chooseFirstTrump') {
    return state;
  }
  const mode = state.roundTopTrumpMode;
  const sortedHands: Record<Seat, Card[]> = {
    0: sortHand(state.hands[0], suit, mode),
    1: sortHand(state.hands[1], suit, mode),
    2: sortHand(state.hands[2], suit, mode),
    3: sortHand(state.hands[3], suit, mode),
  };

  return enterDealChecksOrPlay(
    {
      ...state,
      trumpSuit: suit,
      hands: sortedHands,
      currentTurn: state.trumpChooserSeat,
      trickLeader: state.trumpChooserSeat,
    },
    true // low-points already checked on Round 1 deal
  );
}

/**
 * Advances to the next round in the current game, OR starts the next game in the session
 * (keeping cumulative `teamAGamesWon` / `teamBGamesWon` intact!) if the 12-point game just ended.
 */
export function startNextRound(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (state.phase === 'gameOver') {
    return createNewMatch(state.settings, rng, {
      teamAGamesWon: state.teamAGamesWon,
      teamBGamesWon: state.teamBGamesWon,
      totalRoundsPlayed: state.totalRoundsPlayed,
    });
  }

  const nextChooser = getNextSeat(state.trumpChooserSeat);
  const baseNext: GameState = {
    ...state,
    phase: 'chooseRevealStyle',
    roundNumber: state.roundNumber + 1,
    roundTopTrumpMode: state.settings.topTrumpMode,
    trumpChooserSeat: nextChooser,
    trumpReveal: null,
    dealCheck: null,
    orderedFourQueensTeam: null,
    trumpSwap: null,
    hands: emptyHands(),
    currentTrick: [],
    currentTurn: nextChooser,
    trickLeader: nextChooser,
    lastCompletedTrick: null,
    playedCards: [],
    teamARoundPoints: 0,
    teamBRoundPoints: 0,
    teamATricks: 0,
    teamBTricks: 0,
    lastRoundSummary: null,
  };

  const allowed = getAllowedRevealStyles(state.settings);
  if (allowed.length === 1) {
    return startTrumpReveal(baseNext, allowed[0], rng);
  }
  return baseNext;
}

/**
 * Starts a completely fresh session (resets cumulative game wins to 0:0).
 */
export function startNewSession(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  return createNewMatch(state.settings, rng);
}

/**
 * Initiates one of the trump reveal styles for Round 2+:
 * - `openTop`: flips top card; if high card (Q, J, or ♣7/♣6) draws next up to 3,
 *   with immediate reshuffle on ♣Q or ♣7/♣6, or after 3 consecutive high cards.
 * - `blindThree`: deals 3 blind cards to chooser who picks any trump suit.
 * - `fourTableCards`: opens 1 card + deals 7 per player clockwise; 4 table cards decide trump
 *   (immediate reshuffle on ♣Q or ♣7/♣6).
 */
export function startTrumpReveal(
  state: GameState,
  style: TrumpRevealStyle,
  rng: () => number = Math.random
): GameState {
  if (state.phase !== 'chooseRevealStyle' && state.phase !== 'revealingTrump') {
    return state;
  }

  const chooser = state.trumpChooserSeat;
  const mode = state.roundTopTrumpMode;
  const prevRedealCount = state.trumpReveal?.redealCount ?? 0;
  const deck = shuffleDeck(createDeck(mode), rng);

  if (style === 'openTop') {
    const firstCard = deck[0];
    const immediateReason = getImmediateReshuffleReason(firstCard, mode);
    const isHigh = isPermanentFaceCard(firstCard, mode);
    const reveal: TrumpRevealState = {
      style: 'openTop',
      chooserSeat: chooser,
      deck,
      revealedCards: [{ seat: chooser, card: firstCard }],
      nextDeckIndex: 1,
      blindHand: [],
      partialHands: emptyHands(),
      needsRedeal: immediateReason !== null,
      redealReason: immediateReason,
      redealCount: prevRedealCount,
      decidedTrump: isHigh ? null : firstCard.suit,
      awaitingSuitChoice: false,
    };
    return {
      ...state,
      phase: 'revealingTrump',
      lastRevealStyle: 'openTop',
      trumpReveal: reveal,
      hands: emptyHands(),
    };
  }

  if (style === 'blindThree') {
    const blindHand = sortHandPreTrump(deck.slice(0, 3), mode);
    const hands = emptyHands();
    hands[chooser] = blindHand;
    const reveal: TrumpRevealState = {
      style: 'blindThree',
      chooserSeat: chooser,
      deck,
      revealedCards: [],
      nextDeckIndex: 3,
      blindHand,
      partialHands: emptyHands(),
      needsRedeal: false,
      redealReason: null,
      redealCount: prevRedealCount,
      decidedTrump: null,
      awaitingSuitChoice: true,
    };
    return {
      ...state,
      phase: 'revealingTrump',
      lastRevealStyle: 'blindThree',
      trumpReveal: reveal,
      hands,
    };
  }

  // Style 3: fourTableCards — 1 open card on table + 7 cards in hand per player;
  // those 4 open cards are Trick #1 and decide trump (reshuffle if ♣6/♣7 catches opposing ♣Q).
  const firstOpen = deck[0];
  const firstSeven = deck.slice(1, 8);
  const partialHands = emptyHands();
  partialHands[chooser] = sortHandPreTrump(firstSeven, mode);

  const reveal: TrumpRevealState = {
    style: 'fourTableCards',
    chooserSeat: chooser,
    deck,
    revealedCards: [{ seat: chooser, card: firstOpen }],
    nextDeckIndex: 8,
    blindHand: [],
    partialHands,
    needsRedeal: false,
    redealReason: null,
    redealCount: prevRedealCount,
    decidedTrump: null,
    awaitingSuitChoice: false,
  };

  return {
    ...state,
    phase: 'revealingTrump',
    lastRevealStyle: 'fourTableCards',
    trumpReveal: reveal,
    hands: { ...partialHands },
  };
}

export function advanceTrumpReveal(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (state.phase !== 'revealingTrump' || !state.trumpReveal) {
    return state;
  }

  const reveal = state.trumpReveal;
  const mode = state.roundTopTrumpMode;

  if (reveal.needsRedeal) {
    return startTrumpReveal(
      {
        ...state,
        trumpReveal: { ...reveal, redealCount: reveal.redealCount + 1 },
      },
      reveal.style,
      rng
    );
  }

  if (reveal.decidedTrump) {
    return finalizeTrumpReveal(state);
  }

  if (reveal.style === 'openTop') {
    const nextCard = reveal.deck[reveal.nextDeckIndex];
    const nextRevealed: RevealedTableCard[] = [
      ...reveal.revealedCards,
      { seat: reveal.chooserSeat, card: nextCard },
    ];
    const immediateReason = getImmediateReshuffleReason(nextCard, mode);
    const isHigh = isPermanentFaceCard(nextCard, mode);
    const hitThreeHighCards = isHigh && nextRevealed.length >= 3;
    const redealReason =
      immediateReason ?? (hitThreeHighCards ? 'threeHighCards' : null);

    return {
      ...state,
      trumpReveal: {
        ...reveal,
        revealedCards: nextRevealed,
        nextDeckIndex: reveal.nextDeckIndex + 1,
        decidedTrump: isHigh ? null : nextCard.suit,
        needsRedeal: redealReason !== null,
        redealReason,
      },
    };
  }

  if (reveal.style === 'fourTableCards') {
    const countSoFar = reveal.revealedCards.length;
    if (countSoFar >= 4) {
      return state;
    }
    const nextSeat = ((reveal.chooserSeat + countSoFar) % 4) as Seat;
    const openCard = reveal.deck[reveal.nextDeckIndex];
    const sevenCards = reveal.deck.slice(
      reveal.nextDeckIndex + 1,
      reveal.nextDeckIndex + 8
    );

    const nextRevealed: RevealedTableCard[] = [
      ...reveal.revealedCards,
      { seat: nextSeat, card: openCard },
    ];
    const nextPartialHands: Record<Seat, Card[]> = {
      ...reveal.partialHands,
      [nextSeat]: sortHandPreTrump(sevenCards, mode),
    };

    let decidedTrump: Suit | null = null;
    let needsRedeal = false;
    let redealReason: TrumpRevealState['redealReason'] = null;

    if (nextRevealed.length === 4) {
      const candidateTrump = decideTrumpFromFourCards(nextRevealed, mode);
      if (candidateTrump !== null) {
        const trick1 = resolveTrick(nextRevealed, candidateTrump, mode);
        if (trick1.caughtQueenOfClubs) {
          needsRedeal = true;
          redealReason = 'queenCaughtOnTable';
        } else {
          decidedTrump = candidateTrump;
        }
      }
    }

    return {
      ...state,
      hands: { ...nextPartialHands },
      trumpReveal: {
        ...reveal,
        revealedCards: nextRevealed,
        nextDeckIndex: reveal.nextDeckIndex + 8,
        partialHands: nextPartialHands,
        decidedTrump,
        needsRedeal,
        redealReason,
      },
    };
  }

  return state;
}

export function pickBlindThreeTrump(state: GameState, suit: Suit): GameState {
  if (
    state.phase !== 'revealingTrump' ||
    !state.trumpReveal ||
    state.trumpReveal.style !== 'blindThree'
  ) {
    return state;
  }

  const reveal = state.trumpReveal;
  const chooser = reveal.chooserSeat;
  const mode = state.roundTopTrumpMode;
  const deck = reveal.deck;

  const hands = emptyHands();
  hands[chooser] = sortHand([...deck.slice(0, 3), ...deck.slice(3, 8)], suit, mode);

  let cursor = 8;
  for (let offset = 1; offset <= 3; offset++) {
    const seat = ((chooser + offset) % 4) as Seat;
    hands[seat] = sortHand(deck.slice(cursor, cursor + 8), suit, mode);
    cursor += 8;
  }

  return enterDealChecksOrPlay(
    {
      ...state,
      trumpSuit: suit,
      trumpReveal: null,
      hands,
      currentTurn: chooser,
      trickLeader: chooser,
    },
    false
  );
}

export function finalizeTrumpReveal(state: GameState): GameState {
  if (state.phase !== 'revealingTrump' || !state.trumpReveal) {
    return state;
  }

  const reveal = state.trumpReveal;
  const trump = reveal.decidedTrump;
  if (!trump) {
    return state;
  }
  const chooser = reveal.chooserSeat;
  const mode = state.roundTopTrumpMode;

  if (reveal.style === 'openTop') {
    const deck = reveal.deck;
    const hands = emptyHands();
    hands[chooser] = sortHand(deck.slice(0, 8), trump, mode);
    let cursor = 8;
    for (let offset = 1; offset <= 3; offset++) {
      const seat = ((chooser + offset) % 4) as Seat;
      hands[seat] = sortHand(deck.slice(cursor, cursor + 8), trump, mode);
      cursor += 8;
    }

    return enterDealChecksOrPlay(
      {
        ...state,
        trumpSuit: trump,
        trumpReveal: null,
        hands,
        currentTurn: chooser,
        trickLeader: chooser,
      },
      false
    );
  }

  if (reveal.style === 'fourTableCards') {
    const hands = emptyHands();
    for (const entry of reveal.revealedCards) {
      // The 4 open table cards ARE Trick #1; each player plays the remaining 7 tricks with their 7 cards
      hands[entry.seat] = sortHand(reveal.partialHands[entry.seat], trump, mode);
    }

    const trick1 = resolveTrick(reveal.revealedCards, trump, mode);

    // Low-points (<=13) redeal is auto-skipped in B3 (fourTableCards) because players have 7 cards
    return enterDealChecksOrPlay(
      {
        ...state,
        trumpSuit: trump,
        trumpReveal: null,
        hands,
        playedCards: reveal.revealedCards.map((entry) => entry.card),
        teamARoundPoints: trick1.winnerTeam === 'A' ? trick1.points : 0,
        teamBRoundPoints: trick1.winnerTeam === 'B' ? trick1.points : 0,
        teamATricks: trick1.winnerTeam === 'A' ? 1 : 0,
        teamBTricks: trick1.winnerTeam === 'B' ? 1 : 0,
        currentTurn: trick1.winnerSeat,
        trickLeader: trick1.winnerSeat,
      },
      true
    );
  }

  return state;
}

/**
 * Checks optional post-deal rules before entering single-trump swap / play:
 * 1. Low-points redeal (<= 13 pts in any 8-card hand, auto-skipped in B3 / fourTableCards)
 * 2. All 4 Queens rule (auto-reshuffle OR Order Game — must take all 8 tricks or lose 4 pts)
 */
export function enterDealChecksOrPlay(
  state: GameState,
  skipLowPointsCheck = false
): GameState {
  const skipLow =
    skipLowPointsCheck || state.lastRevealStyle === 'fourTableCards';

  if (state.settings.redealUnder13Points && !skipLow) {
    const low = findLowPointsHand(state.hands, 13);
    if (low) {
      return {
        ...state,
        phase: 'dealCheck',
        dealCheck: {
          kind: 'lowPointsRedeal',
          seat: low.seat,
          handPoints: low.points,
        },
      };
    }
  }

  if (state.settings.fourQueensRule !== 'off') {
    const queensSeat = findFourQueensHolder(state.hands);
    if (queensSeat !== null) {
      if (state.settings.fourQueensRule === 'autoReshuffle') {
        return {
          ...state,
          phase: 'dealCheck',
          dealCheck: {
            kind: 'fourQueensAutoRedeal',
            seat: queensSeat,
          },
        };
      }
      if (queensSeat === 0) {
        return {
          ...state,
          phase: 'dealCheck',
          dealCheck: {
            kind: 'fourQueensHumanPrompt',
            seat: 0,
          },
        };
      }
      const aiOrdered = shouldAiOrderFourQueens(
        state.hands[queensSeat],
        state.trumpSuit,
        state.roundTopTrumpMode
      );
      return {
        ...state,
        phase: 'dealCheck',
        dealCheck: {
          kind: 'fourQueensAiDecision',
          seat: queensSeat,
          aiOrdered,
        },
      };
    }
  }

  return enterPostDealPhase({
    ...state,
    dealCheck: null,
  });
}

/**
 * Redeals the current round in place (preserving scores, game wins, and starter seat on Round 2+).
 */
export function redealCurrentRound(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (state.roundNumber === 1) {
    const fresh = createNewMatch(state.settings, rng, {
      teamAGamesWon: state.teamAGamesWon,
      teamBGamesWon: state.teamBGamesWon,
      totalRoundsPlayed: state.totalRoundsPlayed,
    });
    return {
      ...fresh,
      teamAScore: state.teamAScore,
      teamBScore: state.teamBScore,
      pendingEggsBonus: state.pendingEggsBonus,
      hadEggsInCurrentGame: state.hadEggsInCurrentGame,
    };
  }

  const chooser = state.trumpChooserSeat;
  const resetRound: GameState = {
    ...state,
    phase: 'chooseRevealStyle',
    roundTopTrumpMode: state.settings.topTrumpMode,
    trumpReveal: null,
    dealCheck: null,
    orderedFourQueensTeam: null,
    trumpSwap: null,
    hands: emptyHands(),
    currentTrick: [],
    currentTurn: chooser,
    trickLeader: chooser,
    lastCompletedTrick: null,
    playedCards: [],
    teamARoundPoints: 0,
    teamBRoundPoints: 0,
    teamATricks: 0,
    teamBTricks: 0,
    lastRoundSummary: null,
  };

  if (state.lastRevealStyle) {
    return startTrumpReveal(resetRound, state.lastRevealStyle, rng);
  }
  const allowed = getAllowedRevealStyles(state.settings);
  if (allowed.length === 1) {
    return startTrumpReveal(resetRound, allowed[0], rng);
  }
  return resetRound;
}

/**
 * Player (or AI) with all 4 Queens chooses to ORDER the game (must take all 8 tricks or lose 4 pts).
 */
export function acceptFourQueensOrder(state: GameState): GameState {
  if (state.phase !== 'dealCheck' || !state.dealCheck) return state;
  const team = getTeamForSeat(state.dealCheck.seat);
  return enterPostDealPhase({
    ...state,
    dealCheck: null,
    orderedFourQueensTeam: team,
  });
}

/**
 * Resolves a tap-to-continue dealCheck banner (redeal OR AI's 4-Queens order decision).
 */
export function confirmDealCheck(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (state.phase !== 'dealCheck' || !state.dealCheck) return state;
  if (
    state.dealCheck.kind === 'fourQueensAiDecision' &&
    state.dealCheck.aiOrdered
  ) {
    return acceptFourQueensOrder(state);
  }
  return redealCurrentRound(state, rng);
}

function executeCardSwap(
  hands: Record<Seat, Card[]>,
  giverSeat: Seat,
  receiverSeat: Seat,
  offeredTrump: Card,
  returnedCard: Card,
  trumpSuit: Suit,
  topTrumpMode: GameSettings['topTrumpMode']
): Record<Seat, Card[]> {
  const nextGiver = sortHand(
    [
      ...hands[giverSeat].filter((c) => c.id !== offeredTrump.id),
      returnedCard,
    ],
    trumpSuit,
    topTrumpMode
  );
  const nextReceiver = sortHand(
    [
      ...hands[receiverSeat].filter((c) => c.id !== returnedCard.id),
      offeredTrump,
    ],
    trumpSuit,
    topTrumpMode
  );

  return {
    ...hands,
    [giverSeat]: nextGiver,
    [receiverSeat]: nextReceiver,
  };
}

export function enterPostDealPhase(
  state: GameState,
  checkedSeats: Seat[] = [],
  teamASwapped = false,
  teamBSwapped = false
): GameState {
  if (!state.settings.allowSingleTrumpSwap) {
    return {
      ...state,
      phase: 'playing',
      trumpSwap: null,
    };
  }

  const mode = state.roundTopTrumpMode;
  const suit = state.trumpSuit;

  if (!teamASwapped) {
    if (!checkedSeats.includes(0)) {
      const myTrumps = getTrumpCardsInHand(state.hands[0], suit, mode);
      if (myTrumps.length === 1) {
        return {
          ...state,
          phase: 'trumpSwap',
          trumpSwap: {
            step: 'humanOffer',
            giverSeat: 0,
            receiverSeat: 2,
            offeredTrump: myTrumps[0],
            returnedCard: null,
            revealCardsToHuman: true,
            checkedSeats,
            teamASwapped,
            teamBSwapped,
          },
        };
      }
    }

    if (!checkedSeats.includes(2)) {
      const partnerTrumps = getTrumpCardsInHand(state.hands[2], suit, mode);
      if (partnerTrumps.length === 1) {
        return {
          ...state,
          phase: 'trumpSwap',
          trumpSwap: {
            step: 'partnerOffersHuman',
            giverSeat: 2,
            receiverSeat: 0,
            offeredTrump: partnerTrumps[0],
            returnedCard: null,
            revealCardsToHuman: true,
            checkedSeats,
            teamASwapped,
            teamBSwapped,
          },
        };
      }
    }
  }

  if (!teamBSwapped) {
    for (const oppSeat of [1, 3] as Seat[]) {
      if (checkedSeats.includes(oppSeat)) continue;
      const oppTrumps = getTrumpCardsInHand(state.hands[oppSeat], suit, mode);
      if (oppTrumps.length !== 1) continue;

      const oppPartner = getPartnerSeat(oppSeat);
      const offered = oppTrumps[0];
      if (
        shouldAiExecuteLastTrumpSwap(
          state.hands[oppSeat],
          state.hands[oppPartner],
          offered,
          suit,
          mode
        )
      ) {
        const returned = chooseAiSwapReturnCard(
          state.hands[oppPartner],
          suit,
          mode
        );
        const swappedHands = executeCardSwap(
          state.hands,
          oppSeat,
          oppPartner,
          offered,
          returned,
          suit,
          mode
        );
        return {
          ...state,
          phase: 'trumpSwap',
          hands: swappedHands,
          trumpSwap: {
            step: 'swapResult',
            giverSeat: oppSeat,
            receiverSeat: oppPartner,
            offeredTrump: offered,
            returnedCard: returned,
            revealCardsToHuman: false,
            checkedSeats: [...checkedSeats, oppSeat, oppPartner],
            teamASwapped,
            teamBSwapped: true,
          },
        };
      }
    }
  }

  return {
    ...state,
    phase: 'playing',
    trumpSwap: null,
  };
}

export function acceptHumanGiveTrumpToPartner(state: GameState): GameState {
  if (state.phase !== 'trumpSwap' || !state.trumpSwap) return state;
  const swap = state.trumpSwap;
  if (swap.step !== 'humanOffer') return state;

  const returned = chooseAiSwapReturnCard(
    state.hands[2],
    state.trumpSuit,
    state.roundTopTrumpMode
  );
  const nextHands = executeCardSwap(
    state.hands,
    0,
    2,
    swap.offeredTrump,
    returned,
    state.trumpSuit,
    state.roundTopTrumpMode
  );

  return {
    ...state,
    hands: nextHands,
    trumpSwap: {
      ...swap,
      step: 'swapResult',
      returnedCard: returned,
      revealCardsToHuman: true,
      checkedSeats: [...swap.checkedSeats, 0, 2],
      teamASwapped: true,
    },
  };
}

export function declineTrumpSwap(state: GameState): GameState {
  if (state.phase !== 'trumpSwap' || !state.trumpSwap) return state;
  const swap = state.trumpSwap;
  if (
    swap.step !== 'humanOffer' &&
    swap.step !== 'partnerOffersHuman' &&
    swap.step !== 'humanPickReturnCard'
  ) {
    return state;
  }

  const nextChecked = [...swap.checkedSeats, swap.giverSeat];
  return enterPostDealPhase(
    state,
    nextChecked,
    swap.teamASwapped,
    swap.teamBSwapped
  );
}

export function beginPickReturnCard(state: GameState): GameState {
  if (state.phase !== 'trumpSwap' || !state.trumpSwap) return state;
  if (state.trumpSwap.step !== 'partnerOffersHuman') return state;

  return {
    ...state,
    trumpSwap: {
      ...state.trumpSwap,
      step: 'humanPickReturnCard',
    },
  };
}

export function completeHumanReturnCardSwap(
  state: GameState,
  cardId: string
): GameState {
  if (state.phase !== 'trumpSwap' || !state.trumpSwap) return state;
  const swap = state.trumpSwap;
  if (swap.step !== 'humanPickReturnCard') return state;

  const legal = getLegalSwapReturnCards(
    state.hands[0],
    state.trumpSuit,
    state.roundTopTrumpMode
  );
  const chosen = legal.find((c) => c.id === cardId);
  if (!chosen) return state;

  const nextHands = executeCardSwap(
    state.hands,
    2,
    0,
    swap.offeredTrump,
    chosen,
    state.trumpSuit,
    state.roundTopTrumpMode
  );

  return {
    ...state,
    hands: nextHands,
    trumpSwap: {
      ...swap,
      step: 'swapResult',
      returnedCard: chosen,
      revealCardsToHuman: true,
      checkedSeats: [...swap.checkedSeats, 0, 2],
      teamASwapped: true,
    },
  };
}

export function continueAfterSwapResult(state: GameState): GameState {
  if (state.phase !== 'trumpSwap' || !state.trumpSwap) return state;
  if (state.trumpSwap.step !== 'swapResult') return state;
  const swap = state.trumpSwap;
  return enterPostDealPhase(
    state,
    swap.checkedSeats,
    swap.teamASwapped,
    swap.teamBSwapped
  );
}

export function playCard(state: GameState, seat: Seat, cardId: string): GameState {
  if (state.phase !== 'playing') {
    return state;
  }
  if (state.currentTurn !== seat) {
    return state;
  }

  const hand = state.hands[seat];
  const card = hand.find((c) => c.id === cardId);
  if (!card) {
    return state;
  }
  const canLeadTrump = isSeatTrumpOwner(seat, state.trumpChooserSeat);
  if (
    !isCardPlayable(
      card,
      hand,
      state.currentTrick,
      state.trumpSuit,
      state.roundTopTrumpMode,
      canLeadTrump
    )
  ) {
    return state;
  }

  const nextHand = hand.filter((c) => c.id !== cardId);
  const nextHands: Record<Seat, Card[]> = {
    ...state.hands,
    [seat]: nextHand,
  };
  const nextTrick = [...state.currentTrick, { seat, card }];
  const nextPlayedCards = [...state.playedCards, card];

  if (nextTrick.length < 4) {
    return {
      ...state,
      hands: nextHands,
      currentTrick: nextTrick,
      currentTurn: getNextSeat(seat),
      playedCards: nextPlayedCards,
    };
  }

  const completed = resolveTrick(
    nextTrick,
    state.trumpSuit,
    state.roundTopTrumpMode
  );
  return {
    ...state,
    phase: 'trickComplete',
    hands: nextHands,
    currentTrick: nextTrick,
    playedCards: nextPlayedCards,
    lastCompletedTrick: completed,
  };
}

export function collectCompletedTrick(state: GameState): GameState {
  if (state.phase !== 'trickComplete' || !state.lastCompletedTrick) {
    return state;
  }

  const trick = state.lastCompletedTrick;
  const teamARoundPoints =
    state.teamARoundPoints + (trick.winnerTeam === 'A' ? trick.points : 0);
  const teamBRoundPoints =
    state.teamBRoundPoints + (trick.winnerTeam === 'B' ? trick.points : 0);
  const teamATricks = state.teamATricks + (trick.winnerTeam === 'A' ? 1 : 0);
  const teamBTricks = state.teamBTricks + (trick.winnerTeam === 'B' ? 1 : 0);

  const immediateQueenCatch =
    state.settings.catchQueenOfClubsRule &&
    trick.caughtQueenOfClubs &&
    trick.caughtQueenTeam !== null;

  const fourQueensFailed =
    state.orderedFourQueensTeam !== null &&
    trick.winnerTeam !== state.orderedFourQueensTeam;

  const allCardsPlayed = state.hands[0].length === 0;

  if (fourQueensFailed || immediateQueenCatch || allCardsPlayed) {
    const outcome = evaluateRoundOutcome({
      roundNumber: state.roundNumber,
      teamAPoints: teamARoundPoints,
      teamBPoints: teamBRoundPoints,
      teamATricks,
      teamBTricks,
      teamAScore: state.teamAScore,
      teamBScore: state.teamBScore,
      teamAGamesWon: state.teamAGamesWon,
      teamBGamesWon: state.teamBGamesWon,
      pendingEggsBonus: state.pendingEggsBonus,
      hadEggsInCurrentGame: state.hadEggsInCurrentGame,
      matchScoreLimit: state.settings.matchScoreLimit,
      scoringMode: state.settings.scoringMode,
      shutoutRule: state.settings.shutoutRule,
      eggsRule: state.settings.eggsRule,
      even30Rule: state.settings.even30Rule,
      caughtQueenTeam: immediateQueenCatch ? trick.caughtQueenTeam : null,
      fourQueensFailedTeam: fourQueensFailed ? state.orderedFourQueensTeam : null,
    });

    const winnerTeam: Team | null = outcome.summary.roundWinnerTeam;

    return {
      ...state,
      phase: outcome.summary.gameWinner ? 'gameOver' : 'roundOver',
      totalRoundsPlayed: state.totalRoundsPlayed + 1,
      orderedFourQueensTeam: null,
      currentTrick: [],
      teamARoundPoints,
      teamBRoundPoints,
      teamATricks,
      teamBTricks,
      teamAScore: outcome.nextTeamAScore,
      teamBScore: outcome.nextTeamBScore,
      teamAGamesWon: outcome.nextTeamAGamesWon,
      teamBGamesWon: outcome.nextTeamBGamesWon,
      pendingEggsBonus: outcome.nextPendingEggsBonus,
      hadEggsInCurrentGame: outcome.nextHadEggsInCurrentGame,
      lastRoundWinnerTeam: winnerTeam,
      lastRoundSummary: outcome.summary,
    };
  }

  return {
    ...state,
    phase: 'playing',
    currentTrick: [],
    currentTurn: trick.winnerSeat,
    trickLeader: trick.winnerSeat,
    teamARoundPoints,
    teamBRoundPoints,
    teamATricks,
    teamBTricks,
  };
}

export function updateSettings(
  state: GameState,
  patch: Partial<GameSettings>
): GameState {
  const nextAiSeats = patch.aiSeatDifficulties
    ? { ...state.settings.aiSeatDifficulties, ...patch.aiSeatDifficulties }
    : patch.aiDifficulty && patch.aiDifficulty !== state.settings.aiDifficulty
      ? {
          1: patch.aiDifficulty,
          2: patch.aiDifficulty,
          3: patch.aiDifficulty,
        }
      : state.settings.aiSeatDifficulties;

  const nextSettings: GameSettings = {
    ...state.settings,
    ...patch,
    aiSeatDifficulties: nextAiSeats,
  };

  if (patch.topTrumpMode && patch.topTrumpMode !== state.roundTopTrumpMode) {
    const mode = patch.topTrumpMode;
    const conv = (c: Card) => convertCardTopTrumpMode(c, mode);
    const sortForState = (cards: Card[]) =>
      state.phase === 'chooseFirstTrump'
        ? sortHandPreTrump(cards, mode)
        : sortHand(cards, state.trumpSuit, mode);

    const nextHands: Record<Seat, Card[]> = {
      0: sortForState(state.hands[0].map(conv)),
      1: sortForState(state.hands[1].map(conv)),
      2: sortForState(state.hands[2].map(conv)),
      3: sortForState(state.hands[3].map(conv)),
    };

    const nextTrick = state.currentTrick.map((p) => ({
      ...p,
      card: conv(p.card),
    }));
    const nextPlayed = state.playedCards.map(conv);
    const nextLastTrick = state.lastCompletedTrick
      ? {
          ...state.lastCompletedTrick,
          plays: state.lastCompletedTrick.plays.map((p) => ({
            ...p,
            card: conv(p.card),
          })),
        }
      : null;

    const nextReveal = state.trumpReveal
      ? {
          ...state.trumpReveal,
          deck: state.trumpReveal.deck.map(conv),
          revealedCards: state.trumpReveal.revealedCards.map((r) => ({
            ...r,
            card: conv(r.card),
          })),
          blindHand: sortHandPreTrump(
            state.trumpReveal.blindHand.map(conv),
            mode
          ),
          partialHands: {
            0: sortHandPreTrump(state.trumpReveal.partialHands[0].map(conv), mode),
            1: sortHandPreTrump(state.trumpReveal.partialHands[1].map(conv), mode),
            2: sortHandPreTrump(state.trumpReveal.partialHands[2].map(conv), mode),
            3: sortHandPreTrump(state.trumpReveal.partialHands[3].map(conv), mode),
          },
        }
      : null;

    const nextSwap = state.trumpSwap
      ? {
          ...state.trumpSwap,
          offeredTrump: conv(state.trumpSwap.offeredTrump),
          returnedCard: state.trumpSwap.returnedCard
            ? conv(state.trumpSwap.returnedCard)
            : null,
        }
      : null;

    return {
      ...state,
      roundTopTrumpMode: mode,
      hands: nextHands,
      currentTrick: nextTrick,
      playedCards: nextPlayed,
      lastCompletedTrick: nextLastTrick,
      trumpReveal: nextReveal,
      trumpSwap: nextSwap,
      settings: nextSettings,
    };
  }

  return {
    ...state,
    settings: nextSettings,
  };
}
