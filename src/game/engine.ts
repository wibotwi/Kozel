import {
  createDeck,
  DEFAULT_SETTINGS,
  evaluateRoundOutcome,
  findLowestTrumpHolder,
  getNextSeat,
  isCardPlayable,
  resolveTrick,
  shuffleDeck,
  sortHand,
} from './rules';
import { Card, GameSettings, GameState, Seat, Team } from './types';

function dealHands(
  trumpSuit: GameSettings['trumpSuit'],
  rng: () => number = Math.random
): Record<Seat, Card[]> {
  const deck = shuffleDeck(createDeck(), rng);
  return {
    0: sortHand(deck.slice(0, 8), trumpSuit),
    1: sortHand(deck.slice(8, 16), trumpSuit),
    2: sortHand(deck.slice(16, 24), trumpSuit),
    3: sortHand(deck.slice(24, 32), trumpSuit),
  };
}

export function createNewMatch(
  settings: Partial<GameSettings> = {},
  rng: () => number = Math.random
): GameState {
  const mergedSettings: GameSettings = { ...DEFAULT_SETTINGS, ...settings };
  const hands = dealHands(mergedSettings.trumpSuit, rng);
  const firstLeader = findLowestTrumpHolder(hands, mergedSettings.trumpSuit);

  return {
    phase: 'playing',
    roundNumber: 1,
    trumpSuit: mergedSettings.trumpSuit,
    hands,
    currentTrick: [],
    currentTurn: firstLeader,
    trickLeader: firstLeader,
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

export function startNextRound(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (state.phase === 'matchOver') {
    return createNewMatch(state.settings, rng);
  }
  const hands = dealHands(state.settings.trumpSuit, rng);
  const nextRoundNumber = state.roundNumber + 1;

  // Classic Kozel: winning team of previous round leads (or lowest trump holder after a tie)
  let nextLeader: Seat;
  if (state.lastRoundWinnerTeam === 'A') {
    nextLeader = nextRoundNumber % 2 === 0 ? 0 : 2;
  } else if (state.lastRoundWinnerTeam === 'B') {
    nextLeader = nextRoundNumber % 2 === 0 ? 1 : 3;
  } else {
    nextLeader = findLowestTrumpHolder(hands, state.settings.trumpSuit);
  }

  return {
    ...state,
    phase: 'playing',
    roundNumber: nextRoundNumber,
    trumpSuit: state.settings.trumpSuit,
    hands,
    currentTrick: [],
    currentTurn: nextLeader,
    trickLeader: nextLeader,
    lastCompletedTrick: null,
    playedCards: [],
    teamARoundPoints: 0,
    teamBRoundPoints: 0,
    teamATricks: 0,
    teamBTricks: 0,
    lastRoundSummary: null,
  };
}

/**
 * Plays a card for the active seat. When the 4th card completes the trick,
 * transitions to `trickComplete` so the UI can briefly display all 4 cards on the table
 * before `collectTrick` sweeps them to the winning team.
 */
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
  if (!isCardPlayable(card, hand, state.currentTrick, state.trumpSuit)) {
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

  const completed = resolveTrick(nextTrick, state.trumpSuit);
  return {
    ...state,
    phase: 'trickComplete',
    hands: nextHands,
    currentTrick: nextTrick,
    playedCards: nextPlayedCards,
    lastCompletedTrick: completed,
  };
}

/**
 * Sweeps the completed trick from the center of the table, updates team points,
 * and either starts the next trick or finalizes the round / match.
 */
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
  return {
    ...state,
    settings: {
      ...state.settings,
      ...patch,
    },
  };
}
