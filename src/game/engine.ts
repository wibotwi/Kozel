import {
  createDeck,
  decideTrumpFromFourCards,
  DEFAULT_SETTINGS,
  evaluateRoundOutcome,
  findJackOfClubsHolder,
  getImmediateReshuffleReason,
  getNextSeat,
  isCardPlayable,
  isPermanentFaceCard,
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

/**
 * Starts a brand-new match:
 * Round 1 deals all 32 cards and finds who holds ♣J («трефовый валет»).
 * That player chooses the first trump suit and leads Trick 1.
 */
export function createNewMatch(
  settings: Partial<GameSettings> = {},
  rng: () => number = Math.random
): GameState {
  const mergedSettings: GameSettings = { ...DEFAULT_SETTINGS, ...settings };

  if (mergedSettings.trumpSelectionMode === 'openTopAlways') {
    const starter: Seat = 0;
    const baseState: GameState = {
      phase: 'chooseRevealStyle',
      roundNumber: 1,
      trumpSuit: 'clubs',
      roundTopTrumpMode: mergedSettings.topTrumpMode,
      trumpChooserSeat: starter,
      trumpReveal: null,
      lastRevealStyle: null,
      hands: emptyHands(),
      currentTrick: [],
      currentTurn: starter,
      trickLeader: starter,
      lastCompletedTrick: null,
      playedCards: [],
      teamARoundPoints: 0,
      teamBRoundPoints: 0,
      teamATricks: 0,
      teamBTricks: 0,
      teamAPenalty: 0,
      teamBPenalty: 0,
      pendingEggsBonus: 0,
      lastRoundWinnerTeam: null,
      lastRoundSummary: null,
      settings: mergedSettings,
    };
    return startTrumpReveal(baseState, 'openTop', rng);
  }

  const hands = dealPreTrumpHands(mergedSettings.topTrumpMode, rng);
  const jackHolder = findJackOfClubsHolder(hands);

  return {
    phase: 'chooseFirstTrump',
    roundNumber: 1,
    trumpSuit: 'clubs',
    roundTopTrumpMode: mergedSettings.topTrumpMode,
    trumpChooserSeat: jackHolder,
    trumpReveal: null,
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
    teamAPenalty: 0,
    teamBPenalty: 0,
    pendingEggsBonus: 0,
    lastRoundWinnerTeam: null,
    lastRoundSummary: null,
    settings: mergedSettings,
  };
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

  return {
    ...state,
    phase: 'playing',
    trumpSuit: suit,
    hands: sortedHands,
    currentTurn: state.trumpChooserSeat,
    trickLeader: state.trumpChooserSeat,
  };
}

/**
 * Advances to the next round (or starts a new match if matchOver).
 * The starting player rotates clockwise each round and either immediately
 * opens the top card (`openTopAlways`) or chooses from 3 reveal styles (`chooseStyle`).
 */
export function startNextRound(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (state.phase === 'matchOver') {
    return createNewMatch(state.settings, rng);
  }

  const nextChooser = getNextSeat(state.trumpChooserSeat);
  const baseNext: GameState = {
    ...state,
    phase: 'chooseRevealStyle',
    roundNumber: state.roundNumber + 1,
    roundTopTrumpMode: state.settings.topTrumpMode,
    trumpChooserSeat: nextChooser,
    trumpReveal: null,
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

  if (state.settings.trumpSelectionMode === 'openTopAlways') {
    return startTrumpReveal(baseNext, 'openTop', rng);
  }
  return baseNext;
}

/**
 * Initiates one of the 3 trump reveal styles:
 * - `openTop`: flips top card; if high card (Q, J, or ♣7/♣6) draws next up to 3, else reshuffles and restarts
 * - `blindThree`: deals 3 blind cards to chooser who then chooses trump suit
 * - `fourTableCards`: opens 1 card + deals 7 per player clockwise; 4 table cards decide trump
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
    // Show chooser's 3 blind cards in their hand (for human)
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

  // Style 3: fourTableCards — open 1st card for chooser and deal their other 7 cards immediately
  const firstOpen = deck[0];
  const firstSeven = deck.slice(1, 8);
  const partialHands = emptyHands();
  partialHands[chooser] = sortHandPreTrump(firstSeven, mode);
  const immediateReason = getImmediateReshuffleReason(firstOpen, mode);

  const reveal: TrumpRevealState = {
    style: 'fourTableCards',
    chooserSeat: chooser,
    deck,
    revealedCards: [{ seat: chooser, card: firstOpen }],
    nextDeckIndex: 8,
    blindHand: [],
    partialHands,
    needsRedeal: immediateReason !== null,
    redealReason: immediateReason,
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

/**
 * Advances a multi-step reveal (Style 1 redrawing after high card, Style 3 revealing next player's card + 7 cards,
 * or reshuffling when ♣Q, ♣7/♣6, or 3 consecutive high cards appear).
 */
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
    const restarted = startTrumpReveal(
      {
        ...state,
        trumpReveal: { ...reveal, redealCount: reveal.redealCount + 1 },
      },
      reveal.style,
      rng
    );
    return restarted;
  }

  if (reveal.decidedTrump) {
    return finalizeTrumpReveal(state);
  }

  // Style 1: flip next top card (up to 3 total; immediate reshuffle on ♣Q or ♣7/♣6)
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

  // Style 3: open next clockwise player's card and deal their 7 cards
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

    const immediateReason = getImmediateReshuffleReason(openCard, mode);
    let decidedTrump: Suit | null = null;
    let needsRedeal = immediateReason !== null;
    let redealReason: TrumpRevealState['redealReason'] = immediateReason;

    if (!needsRedeal && nextRevealed.length === 4) {
      decidedTrump = decideTrumpFromFourCards(nextRevealed, mode);
      if (decidedTrump === null) {
        needsRedeal = true;
        redealReason = 'threeHighCards';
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

/**
 * Style 2 (`blindThree`): chooser picks the trump suit after inspecting their 3 blind cards,
 * then deals the remaining 5 cards to chooser + 8 cards to each of the other 3 seats.
 */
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
  // Chooser gets their 3 blind cards + next 5 cards
  hands[chooser] = sortHand([...deck.slice(0, 3), ...deck.slice(3, 8)], suit, mode);

  let cursor = 8;
  for (let offset = 1; offset <= 3; offset++) {
    const seat = ((chooser + offset) % 4) as Seat;
    hands[seat] = sortHand(deck.slice(cursor, cursor + 8), suit, mode);
    cursor += 8;
  }

  return {
    ...state,
    phase: 'playing',
    trumpSuit: suit,
    trumpReveal: null,
    hands,
    currentTurn: chooser,
    trickLeader: chooser,
  };
}

/**
 * Completes Style 1 or Style 3 once `decidedTrump` is set:
 * assigns all 32 cards to the 4 hands, sorts them for the new trump, and begins Trick 1.
 */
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
    // Chooser keeps the opened card(s) at start of deck + remaining up to 8
    hands[chooser] = sortHand(deck.slice(0, 8), trump, mode);
    let cursor = 8;
    for (let offset = 1; offset <= 3; offset++) {
      const seat = ((chooser + offset) % 4) as Seat;
      hands[seat] = sortHand(deck.slice(cursor, cursor + 8), trump, mode);
      cursor += 8;
    }

    return {
      ...state,
      phase: 'playing',
      trumpSuit: trump,
      trumpReveal: null,
      hands,
      currentTurn: chooser,
      trickLeader: chooser,
    };
  }

  if (reveal.style === 'fourTableCards') {
    const hands = emptyHands();
    for (const entry of reveal.revealedCards) {
      const combined = [entry.card, ...reveal.partialHands[entry.seat]];
      hands[entry.seat] = sortHand(combined, trump, mode);
    }

    return {
      ...state,
      phase: 'playing',
      trumpSuit: trump,
      trumpReveal: null,
      hands,
      currentTurn: chooser,
      trickLeader: chooser,
    };
  }

  return state;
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
  if (
    !isCardPlayable(
      card,
      hand,
      state.currentTrick,
      state.trumpSuit,
      state.roundTopTrumpMode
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

  const allCardsPlayed = state.hands[0].length === 0;

  if (immediateQueenCatch || allCardsPlayed) {
    const outcome = evaluateRoundOutcome({
      roundNumber: state.roundNumber,
      teamAPoints: teamARoundPoints,
      teamBPoints: teamBRoundPoints,
      teamATricks,
      teamBTricks,
      teamAPenalty: state.teamAPenalty,
      teamBPenalty: state.teamBPenalty,
      pendingEggsBonus: state.pendingEggsBonus,
      matchPenaltyLimit: state.settings.matchPenaltyLimit,
      even30Rule: state.settings.even30Rule,
      caughtQueenTeam: immediateQueenCatch ? trick.caughtQueenTeam : null,
    });

    const winnerTeam: Team | null =
      outcome.summary.loserTeam === 'A'
        ? 'B'
        : outcome.summary.loserTeam === 'B'
          ? 'A'
          : null;

    return {
      ...state,
      phase: outcome.summary.matchWinner ? 'matchOver' : 'roundOver',
      currentTrick: [],
      teamARoundPoints,
      teamBRoundPoints,
      teamATricks,
      teamBTricks,
      teamAPenalty: outcome.nextTeamAPenalty,
      teamBPenalty: outcome.nextTeamBPenalty,
      pendingEggsBonus: outcome.nextPendingEggsBonus,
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
  const nextSettings: GameSettings = {
    ...state.settings,
    ...patch,
  };

  // If player toggles ♣7/♣6 or trump selection mode before Round 1 starts playing, re-deal cleanly
  if (
    ((patch.topTrumpMode && patch.topTrumpMode !== state.roundTopTrumpMode) ||
      (patch.trumpSelectionMode &&
        patch.trumpSelectionMode !== state.settings.trumpSelectionMode)) &&
    state.roundNumber === 1 &&
    state.playedCards.length === 0 &&
    (state.phase === 'chooseFirstTrump' ||
      state.phase === 'chooseRevealStyle' ||
      state.phase === 'revealingTrump')
  ) {
    return createNewMatch(nextSettings);
  }

  return {
    ...state,
    settings: nextSettings,
  };
}
