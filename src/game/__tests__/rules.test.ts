import { describe, expect, it } from 'vitest';
import {
  chooseAiCard,
  chooseAiSuitFromHand,
  chooseAiTrumpRevealStyle,
} from '../ai';
import {
  acceptFourQueensOrder,
  acceptHumanGiveTrumpToPartner,
  advanceTrumpReveal,
  beginPickReturnCard,
  collectCompletedTrick,
  completeHumanReturnCardSwap,
  confirmDealCheck,
  continueAfterSwapResult,
  createNewMatch,
  declineTrumpSwap,
  enterDealChecksOrPlay,
  enterPostDealPhase,
  finalizeTrumpReveal,
  pickBlindThreeTrump,
  playCard,
  redealCurrentRound,
  selectFirstTrump,
  startNextRound,
  startTrumpReveal,
  updateSettings,
} from '../engine';
import {
  createCard,
  createDeck,
  decideTrumpFromFourCards,
  evaluateRoundOutcome,
  findFourQueensHolder,
  findLowPointsHand,
  getAiDifficultyForSeat,
  getAllowedRevealStyles,
  getCardPoints,
  getFourCardsWinningSeat,
  getLegalMoves,
  getLegalSwapReturnCards,
  getOrderedTrumpCards,
  getTrumpCardsInHand,
  isTrump,
  resolveTrick,
} from '../rules';
import { getTeamDisplay } from '../teamDisplay';
import { AiDifficulty, ScoringMode, Seat, TopTrumpMode } from '../types';

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('Kozel deck & trump hierarchy (♣7 Кочерга and ♣6 Шаха)', () => {
  it('has 32 cards totaling 120 points in both ♣7 and ♣6 modes', () => {
    for (const mode of ['seven', 'six'] as TopTrumpMode[]) {
      const deck = createDeck(mode);
      expect(deck).toHaveLength(32);
      const totalPoints = deck.reduce((sum, c) => sum + getCardPoints(c), 0);
      expect(totalPoints).toBe(120);
    }
  });

  it('orders trumps with ♣7 or ♣6 at the top', () => {
    const trumps7 = getOrderedTrumpCards('clubs', 'seven');
    expect(trumps7).toHaveLength(14);
    expect(trumps7[0].id).toBe('7_clubs');

    const trumps6 = getOrderedTrumpCards('clubs', 'six');
    expect(trumps6).toHaveLength(14);
    expect(trumps6[0].id).toBe('6_clubs');

    const hearts6 = getOrderedTrumpCards('hearts', 'six');
    expect(hearts6).toHaveLength(15);
    expect(hearts6[0].id).toBe('6_clubs');
    expect(isTrump(createCard('clubs', 'A'), 'hearts', 'six')).toBe(false);
  });
});

describe('Follow-suit, trump-owner lead rule & trick resolution', () => {
  it('excludes ♥Q and ♥J when following a plain ♥ lead', () => {
    const hand = [
      createCard('hearts', 'Q'),
      createCard('hearts', 'J'),
      createCard('hearts', '9'),
      createCard('spades', 'A'),
    ];
    const trick = [{ seat: 0 as Seat, card: createCard('hearts', 'A') }];
    const legal = getLegalMoves(hand, trick, 'clubs', 'seven');
    expect(legal.map((c) => c.id)).toEqual(['9_hearts']);
  });

  it('forbids non-trump-owning team from leading trump unless all cards are trumps', () => {
    const mixedHand = [
      createCard('clubs', 'Q'),
      createCard('hearts', 'A'),
      createCard('spades', '9'),
    ];
    // Non-owner leading -> only plain cards legal
    const restricted = getLegalMoves(mixedHand, [], 'clubs', 'seven', false);
    expect(restricted.map((c) => c.id)).toEqual(['A_hearts', '9_spades']);

    // Trump owner leading -> all cards legal
    const owner = getLegalMoves(mixedHand, [], 'clubs', 'seven', true);
    expect(owner).toHaveLength(3);

    // Non-owner holding ONLY trumps -> all trumps allowed
    const allTrumps = [
      createCard('clubs', 'Q'),
      createCard('diamonds', 'J'),
      createCard('clubs', 'A'),
    ];
    const allowedAll = getLegalMoves(allTrumps, [], 'clubs', 'seven', false);
    expect(allowedAll).toHaveLength(3);
  });

  it('detects ♣6/♣7 catching opposing ♣Q and ignores partner play', () => {
    const caught = resolveTrick(
      [
        { seat: 0, card: createCard('clubs', 'Q') },
        { seat: 1, card: createCard('clubs', '6') },
        { seat: 2, card: createCard('clubs', '8') },
        { seat: 3, card: createCard('diamonds', 'J') },
      ],
      'hearts',
      'six'
    );
    expect(caught.caughtQueenOfClubs).toBe(true);
    expect(caught.caughtQueenTeam).toBe('A');

    const partner = resolveTrick(
      [
        { seat: 0, card: createCard('clubs', 'Q') },
        { seat: 1, card: createCard('clubs', '8') },
        { seat: 2, card: createCard('clubs', '7') },
        { seat: 3, card: createCard('diamonds', 'J') },
      ],
      'clubs',
      'seven'
    );
    expect(partner.caughtQueenOfClubs).toBe(false);
  });
});

describe('Penalty vs Win scoring, exact 30/90 & Dry Kozel (Сухой козёл)', () => {
  it('supports Penalty Points mode and Win Points mode symmetrically', () => {
    const pen = evaluateRoundOutcome({
      roundNumber: 1,
      teamAPoints: 90,
      teamBPoints: 30,
      teamATricks: 6,
      teamBTricks: 2,
      teamAScore: 0,
      teamBScore: 0,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'penalty',
      even30Rule: 'penalty4',
    });
    expect(pen.nextTeamAScore).toBe(0);
    expect(pen.nextTeamBScore).toBe(4);

    const win = evaluateRoundOutcome({
      roundNumber: 1,
      teamAPoints: 90,
      teamBPoints: 30,
      teamATricks: 6,
      teamBTricks: 2,
      teamAScore: 0,
      teamBScore: 0,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'win',
      even30Rule: 'penalty2', // exact 30 is safe -> 2 win pts
    });
    expect(win.nextTeamAScore).toBe(2);
    expect(win.nextTeamBScore).toBe(0);
  });

  it('awards 6 pts for 0-point shutout in sixPoints mode', () => {
    const res = evaluateRoundOutcome({
      roundNumber: 1,
      teamAPoints: 120,
      teamBPoints: 0,
      teamATricks: 8,
      teamBTricks: 0,
      teamAScore: 4,
      teamBScore: 2,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'win',
      shutoutRule: 'sixPoints',
    });
    expect(res.summary.reason).toBe('shutout');
    expect(res.nextTeamAScore).toBe(10);
    expect(res.nextTeamAGamesWon).toBe(0);
  });

  it('Dry Kozel (Сухой козёл): grants +1 game win immediately, adds 0 pts to current game, and continues current game', () => {
    const res = evaluateRoundOutcome({
      roundNumber: 3,
      teamAPoints: 120,
      teamBPoints: 0,
      teamATricks: 8,
      teamBTricks: 0,
      teamAScore: 6,
      teamBScore: 4,
      teamAGamesWon: 1,
      teamBGamesWon: 1,
      pendingEggsBonus: 2,
      matchScoreLimit: 12,
      scoringMode: 'win',
      shutoutRule: 'dryKozel',
    });
    expect(res.summary.reason).toBe('dryKozel');
    expect(res.summary.dryKozelWinner).toBe('A');
    expect(res.summary.gameWinner).toBeNull(); // current game continues!
    expect(res.nextTeamAScore).toBe(6); // 0 pts added to current game!
    expect(res.nextTeamBScore).toBe(4);
    expect(res.nextTeamAGamesWon).toBe(2); // +1 game win!
    expect(res.nextTeamBGamesWon).toBe(1);
    expect(res.nextPendingEggsBonus).toBe(2); // eggs preserved
  });

  it('increments cumulative Games Won when reaching 12 in either scoring mode', () => {
    const winFinish = evaluateRoundOutcome({
      roundNumber: 5,
      teamAPoints: 70,
      teamBPoints: 50,
      teamATricks: 5,
      teamBTricks: 3,
      teamAScore: 10,
      teamBScore: 6,
      teamAGamesWon: 1,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'win',
    });
    expect(winFinish.summary.gameWinner).toBe('A');
    expect(winFinish.nextTeamAGamesWon).toBe(2);

    const penFinish = evaluateRoundOutcome({
      roundNumber: 5,
      teamAPoints: 70,
      teamBPoints: 50,
      teamATricks: 5,
      teamBTricks: 3,
      teamAScore: 6,
      teamBScore: 10,
      teamAGamesWon: 1,
      teamBGamesWon: 2,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'penalty',
    });
    expect(penFinish.summary.gameWinner).toBe('A');
    expect(penFinish.nextTeamAGamesWon).toBe(2);
    expect(penFinish.nextTeamBGamesWon).toBe(2);
    expect(penFinish.summary.wonWithTails).toBe(false);
    expect(penFinish.summary.rottenEggsTeam).toBeNull();
  });

  it('triggers Win with Tails («с хвостами») at 14+ pts and Rotten Eggs («тухлые яйца») if a 60:60 occurred', () => {
    // Round 1: 60:60 tie sets hadEggsInCurrentGame = true
    const tie = evaluateRoundOutcome({
      roundNumber: 1,
      teamAPoints: 60,
      teamBPoints: 60,
      teamATricks: 4,
      teamBTricks: 4,
      teamAScore: 8,
      teamBScore: 10,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      hadEggsInCurrentGame: false,
      matchScoreLimit: 12,
      scoringMode: 'penalty',
    });
    expect(tie.nextHadEggsInCurrentGame).toBe(true);
    expect(tie.nextPendingEggsBonus).toBe(2);

    // Round 2: Team B loses (<60 = +2, plus +2 eggs = +4 -> 10 + 4 = 14 penalty pts!)
    const finish = evaluateRoundOutcome({
      roundNumber: 2,
      teamAPoints: 70,
      teamBPoints: 50,
      teamATricks: 5,
      teamBTricks: 3,
      teamAScore: tie.nextTeamAScore,
      teamBScore: tie.nextTeamBScore,
      teamAGamesWon: tie.nextTeamAGamesWon,
      teamBGamesWon: tie.nextTeamBGamesWon,
      pendingEggsBonus: tie.nextPendingEggsBonus,
      hadEggsInCurrentGame: tie.nextHadEggsInCurrentGame,
      matchScoreLimit: 12,
      scoringMode: 'penalty',
    });
    expect(finish.nextTeamBScore).toBe(14);
    expect(finish.summary.gameWinner).toBe('A');
    expect(finish.summary.wonWithTails).toBe(true);
    expect(finish.summary.rottenEggsTeam).toBe('B');
  });
});

describe('♣J First Trump, Allow/Disallow B2/B3 Toggles & Immediate ♣Q/♣7/♣6 Reshuffle', () => {
  it('ALWAYS starts Round 1 with the ♣J holder and rotates clockwise on Round 2', () => {
    const rng = seededRng(101);
    const initial = createNewMatch({}, rng);
    expect(initial.phase).toBe('chooseFirstTrump');
    const chooser = initial.trumpChooserSeat;
    expect(
      initial.hands[chooser].some((c) => c.suit === 'clubs' && c.rank === 'J')
    ).toBe(true);

    const playing = selectFirstTrump(initial, 'hearts');
    expect(['playing', 'trumpSwap']).toContain(playing.phase);
    expect(playing.trumpSuit).toBe('hearts');

    const round2 = startNextRound({ ...playing, phase: 'roundOver' }, rng);
    expect(round2.phase).toBe('chooseRevealStyle');
    expect(round2.trumpChooserSeat).toBe(((chooser + 1) % 4) as Seat);
  });

  it('auto-runs Open Top Card on Round 2 when both Blind 3 and 4 Table Cards are disallowed', () => {
    const rng = seededRng(101);
    const initial = createNewMatch(
      { allowBlindThree: false, allowFourTableCards: false },
      rng
    );
    expect(getAllowedRevealStyles(initial.settings)).toEqual(['openTop']);

    const round2 = startNextRound({ ...initial, phase: 'roundOver' }, rng);
    expect(round2.phase).toBe('revealingTrump');
    expect(round2.trumpReveal?.style).toBe('openTop');
  });

  it('Open Top Card: reshuffles after 3 high cards and immediately on ♣Q or ♣7/♣6', () => {
    const rng = seededRng(7);
    let state = startNextRound(
      { ...createNewMatch({ topTrumpMode: 'seven' }, rng), phase: 'roundOver' },
      rng
    );
    state = startTrumpReveal(state, 'openTop', rng);

    const deck3High = [
      createCard('spades', 'Q'),
      createCard('spades', 'J'),
      createCard('hearts', 'Q'),
      ...createDeck('seven').filter(
        (c) => !['Q_spades', 'J_spades', 'Q_hearts'].includes(c.id)
      ),
    ];
    state = {
      ...state,
      trumpReveal: {
        ...state.trumpReveal!,
        deck: deck3High,
        revealedCards: [{ seat: state.trumpChooserSeat, card: deck3High[0] }],
        nextDeckIndex: 1,
        decidedTrump: null,
        needsRedeal: false,
        redealReason: null,
      },
    };
    state = advanceTrumpReveal(state, rng);
    expect(state.trumpReveal?.needsRedeal).toBe(false);
    state = advanceTrumpReveal(state, rng);
    expect(state.trumpReveal?.needsRedeal).toBe(true);
    expect(state.trumpReveal?.redealReason).toBe('threeHighCards');

    // Immediate reshuffle on ♣Q
    const deckQ = [
      createCard('hearts', 'J'),
      createCard('clubs', 'Q'),
      ...createDeck('seven').filter((c) => !['J_hearts', 'Q_clubs'].includes(c.id)),
    ];
    state = {
      ...state,
      trumpReveal: {
        ...state.trumpReveal!,
        deck: deckQ,
        revealedCards: [{ seat: state.trumpChooserSeat, card: deckQ[0] }],
        nextDeckIndex: 1,
        decidedTrump: null,
        needsRedeal: false,
        redealReason: null,
      },
    };
    state = advanceTrumpReveal(state, rng);
    expect(state.trumpReveal?.needsRedeal).toBe(true);
    expect(state.trumpReveal?.redealReason).toBe('queenOfClubs');

    // Immediate reshuffle on ♣6 in six mode
    let state6 = startNextRound(
      { ...createNewMatch({ topTrumpMode: 'six' }, rng), phase: 'roundOver' },
      rng
    );
    state6 = startTrumpReveal(state6, 'openTop', rng);
    const deck6 = [
      createCard('spades', 'J'),
      createCard('clubs', '6'),
      ...createDeck('six').filter((c) => !['J_spades', '6_clubs'].includes(c.id)),
    ];
    state6 = {
      ...state6,
      trumpReveal: {
        ...state6.trumpReveal!,
        deck: deck6,
        revealedCards: [{ seat: state6.trumpChooserSeat, card: deck6[0] }],
        nextDeckIndex: 1,
        decidedTrump: null,
        needsRedeal: false,
        redealReason: null,
      },
    };
    state6 = advanceTrumpReveal(state6, rng);
    expect(state6.trumpReveal?.needsRedeal).toBe(true);
    expect(state6.trumpReveal?.redealReason).toBe('topTrump');
  });

  it('AI reveal style respects 95%/2.5%/2.5% and allow/disallow flags', () => {
    const rng = seededRng(12345);
    const counts = { openTop: 0, blindThree: 0, fourTableCards: 0 };
    const total = 20000;
    for (let i = 0; i < total; i++) {
      counts[chooseAiTrumpRevealStyle(rng, true, true)] += 1;
    }
    expect(counts.openTop / total).toBeCloseTo(0.95, 2);
    expect(counts.blindThree / total).toBeCloseTo(0.025, 2);
    expect(counts.fourTableCards / total).toBeCloseTo(0.025, 2);

    // When Blind 3 disabled, it is never chosen
    for (let i = 0; i < 500; i++) {
      expect(chooseAiTrumpRevealStyle(rng, false, true)).not.toBe('blindThree');
    }
  });

  it('decideTrumpFromFourCards uses first normal card, or first special if all 4 are specials', () => {
    // 1st card is ♠9 (normal) -> Spades is trump, none of ♥9 / ♥K / ♠8 override it
    expect(
      decideTrumpFromFourCards([
        { seat: 0, card: createCard('spades', '9') },
        { seat: 1, card: createCard('hearts', '9') },
        { seat: 2, card: createCard('hearts', 'K') },
        { seat: 3, card: createCard('spades', '8') },
      ])
    ).toBe('spades');

    // 1st card is special (♥Q), 2nd is normal (♦10) -> Diamonds is trump
    expect(
      decideTrumpFromFourCards([
        { seat: 0, card: createCard('hearts', 'Q') },
        { seat: 1, card: createCard('diamonds', '10') },
        { seat: 2, card: createCard('spades', 'A') },
        { seat: 3, card: createCard('clubs', '9') },
      ])
    ).toBe('diamonds');

    // All 4 cards are special trumps -> 1st special (♥J) names the trump suit
    expect(
      decideTrumpFromFourCards([
        { seat: 0, card: createCard('hearts', 'J') },
        { seat: 1, card: createCard('diamonds', 'Q') },
        { seat: 2, card: createCard('spades', 'J') },
        { seat: 3, card: createCard('spades', 'Q') },
      ])
    ).toBe('hearts');
  });
});

describe('Single-Trump Partner Swap («Отдача последнего козыря»)', () => {
  it('lets human with 1 trump pass it to partner and receive 1 non-trump back', () => {
    const base = createNewMatch({ allowSingleTrumpSwap: true }, seededRng(1));
    const hands = {
      0: [
        createCard('hearts', '8'),
        createCard('spades', 'A'),
        createCard('spades', '10'),
        createCard('spades', 'K'),
        createCard('spades', '9'),
        createCard('diamonds', 'A'),
        createCard('diamonds', '10'),
        createCard('diamonds', 'K'),
      ],
      2: [
        createCard('clubs', 'Q'),
        createCard('spades', 'Q'),
        createCard('hearts', 'A'),
        createCard('hearts', '10'),
        createCard('clubs', '9'),
        createCard('clubs', '8'),
        createCard('diamonds', '8'),
        createCard('diamonds', '7'),
      ],
      1: [
        createCard('hearts', 'Q'),
        createCard('diamonds', 'Q'),
        createCard('clubs', 'J'),
        createCard('spades', 'J'),
        createCard('clubs', 'A'),
        createCard('clubs', '10'),
        createCard('clubs', 'K'),
        createCard('spades', '8'),
      ],
      3: [
        createCard('hearts', 'J'),
        createCard('diamonds', 'J'),
        createCard('clubs', '7'),
        createCard('hearts', 'K'),
        createCard('hearts', '9'),
        createCard('hearts', '7'),
        createCard('spades', '7'),
        createCard('diamonds', '9'),
      ],
    };

    let state = enterPostDealPhase({
      ...base,
      trumpSuit: 'hearts',
      roundTopTrumpMode: 'seven',
      hands,
    });
    expect(state.phase).toBe('trumpSwap');
    expect(state.trumpSwap?.step).toBe('humanOffer');

    state = acceptHumanGiveTrumpToPartner(state);
    expect(getTrumpCardsInHand(state.hands[0], 'hearts', 'seven')).toHaveLength(0);
    expect(state.hands[2].some((c) => c.id === '8_hearts')).toBe(true);

    state = continueAfterSwapResult(state);
    expect(state.phase).toBe('playing');
  });

  it('lets partner with 1 trump offer it to human and enforces non-trump return', () => {
    const base = createNewMatch({ allowSingleTrumpSwap: true }, seededRng(2));
    const hands = {
      0: [
        createCard('clubs', 'Q'),
        createCard('spades', 'Q'),
        createCard('hearts', 'A'),
        createCard('spades', 'A'),
        createCard('spades', '9'),
        createCard('diamonds', '9'),
        createCard('diamonds', '8'),
        createCard('diamonds', '7'),
      ],
      2: [
        createCard('diamonds', 'J'),
        createCard('spades', '10'),
        createCard('spades', 'K'),
        createCard('spades', '8'),
        createCard('spades', '7'),
        createCard('clubs', 'A'),
        createCard('clubs', '10'),
        createCard('clubs', 'K'),
      ],
      1: [
        createCard('hearts', 'Q'),
        createCard('diamonds', 'Q'),
        createCard('clubs', 'J'),
        createCard('spades', 'J'),
        createCard('clubs', '9'),
        createCard('clubs', '8'),
        createCard('diamonds', 'A'),
        createCard('diamonds', '10'),
      ],
      3: [
        createCard('hearts', 'J'),
        createCard('clubs', '7'),
        createCard('hearts', '10'),
        createCard('hearts', 'K'),
        createCard('hearts', '9'),
        createCard('hearts', '8'),
        createCard('hearts', '7'),
        createCard('diamonds', 'K'),
      ],
    };

    let state = enterPostDealPhase({
      ...base,
      trumpSuit: 'hearts',
      roundTopTrumpMode: 'seven',
      hands,
    });
    expect(state.phase).toBe('trumpSwap');
    expect(state.trumpSwap?.step).toBe('partnerOffersHuman');

    state = beginPickReturnCard(state);
    expect(completeHumanReturnCardSwap(state, 'Q_clubs')).toBe(state);

    state = completeHumanReturnCardSwap(state, '7_diamonds');
    expect(state.hands[0].some((c) => c.id === 'J_diamonds')).toBe(true);
    expect(state.hands[2].some((c) => c.id === '7_diamonds')).toBe(true);
  });
});

describe('Full AI match simulation across difficulties, modes & cumulative wins', () => {
  it.each<[AiDifficulty, TopTrumpMode, ScoringMode]>([
    ['easy', 'seven', 'penalty'],
    ['medium', 'six', 'win'],
    ['hard', 'seven', 'penalty'],
  ])(
    'plays a complete game to 12 and carries game wins into next game (%s / %s / %s)',
    (difficulty, mode, scoringMode) => {
      const rng = seededRng(difficulty === 'easy' ? 11 : difficulty === 'medium' ? 22 : 33);
      let state = createNewMatch(
        {
          aiDifficulty: difficulty,
          topTrumpMode: mode,
          scoringMode,
          catchQueenOfClubsRule: true,
        },
        rng
      );
      let guard = 0;

      while (state.phase !== 'gameOver' && guard < 2500) {
        guard++;
        if (state.phase === 'chooseFirstTrump') {
          const suit = chooseAiSuitFromHand(
            state.hands[state.trumpChooserSeat],
            state.roundTopTrumpMode,
            difficulty,
            rng
          );
          state = selectFirstTrump(state, suit);
        } else if (state.phase === 'chooseRevealStyle') {
          const style = chooseAiTrumpRevealStyle(
            rng,
            state.settings.allowBlindThree,
            state.settings.allowFourTableCards
          );
          state = startTrumpReveal(state, style, rng);
        } else if (state.phase === 'revealingTrump') {
          if (state.trumpReveal?.awaitingSuitChoice) {
            const suit = chooseAiSuitFromHand(
              state.trumpReveal.blindHand,
              state.roundTopTrumpMode,
              difficulty,
              rng
            );
            state = pickBlindThreeTrump(state, suit);
          } else {
            state = advanceTrumpReveal(state, rng);
          }
        } else if (state.phase === 'dealCheck' && state.dealCheck) {
          if (state.dealCheck.kind === 'fourQueensHumanPrompt') {
            state = acceptFourQueensOrder(state);
          } else {
            state = confirmDealCheck(state, rng);
          }
        } else if (state.phase === 'trumpSwap' && state.trumpSwap) {
          if (state.trumpSwap.step === 'humanOffer') {
            state = acceptHumanGiveTrumpToPartner(state);
          } else if (state.trumpSwap.step === 'partnerOffersHuman') {
            state = beginPickReturnCard(state);
          } else if (state.trumpSwap.step === 'humanPickReturnCard') {
            const legal = getLegalSwapReturnCards(
              state.hands[0],
              state.trumpSuit,
              state.roundTopTrumpMode
            );
            state = completeHumanReturnCardSwap(state, legal[0].id);
          } else if (state.trumpSwap.step === 'swapResult') {
            state = continueAfterSwapResult(state);
          } else {
            state = declineTrumpSwap(state);
          }
        } else if (state.phase === 'playing') {
          const seat = state.currentTurn;
          const card = chooseAiCard(state, seat, rng);
          const next = playCard(state, seat, card.id);
          expect(next).not.toBe(state);
          state = next;
        } else if (state.phase === 'trickComplete') {
          state = collectCompletedTrick(state);
        } else if (state.phase === 'roundOver') {
          if (
            state.lastRoundSummary?.reason !== 'queenCaught' &&
            state.lastRoundSummary?.reason !== 'fourQueensFailed'
          ) {
            expect(state.teamARoundPoints + state.teamBRoundPoints).toBe(120);
          }
          state = startNextRound(state, rng);
        }
      }

      expect(state.phase).toBe('gameOver');
      expect(state.teamAGamesWon + state.teamBGamesWon).toBeGreaterThanOrEqual(1);

      // Starting next game preserves cumulative game wins & resets 0..12 score
      const nextGame = startNextRound(state, rng);
      expect(['chooseFirstTrump', 'dealCheck']).toContain(nextGame.phase);
      expect(nextGame.teamAScore).toBe(0);
      expect(nextGame.teamBScore).toBe(0);
      expect(nextGame.teamAGamesWon).toBe(state.teamAGamesWon);
      expect(nextGame.teamBGamesWon).toBe(state.teamBGamesWon);
    }
  );
});

describe('Live mid-game rule switching, per-seat AI levels & Red/Black teams', () => {
  it('immediately converts ♣7 ↔ ♣6 across hands, tricks, and played cards mid-game', () => {
    const rng = seededRng(99);
    let state = createNewMatch(
      { topTrumpMode: 'seven', allowSingleTrumpSwap: false, redealUnder13Points: false },
      rng
    );
    state = selectFirstTrump(state, 'hearts');

    const allCardsBefore = [
      ...state.hands[0],
      ...state.hands[1],
      ...state.hands[2],
      ...state.hands[3],
    ];
    expect(allCardsBefore.some((c) => c.id === '7_clubs')).toBe(true);
    expect(allCardsBefore.some((c) => c.id === '6_clubs')).toBe(false);

    // Switch live from Kocherga (7) to Shakha (6)
    const converted = updateSettings(state, { topTrumpMode: 'six' });
    expect(converted.roundTopTrumpMode).toBe('six');
    const allCardsAfter = [
      ...converted.hands[0],
      ...converted.hands[1],
      ...converted.hands[2],
      ...converted.hands[3],
    ];
    expect(allCardsAfter).toHaveLength(32);
    expect(allCardsAfter.some((c) => c.id === '6_clubs')).toBe(true);
    expect(allCardsAfter.some((c) => c.id === '7_clubs')).toBe(false);

    // Switch back from Shakha (6) to Kocherga (7)
    const convertedBack = updateSettings(converted, { topTrumpMode: 'seven' });
    expect(convertedBack.roundTopTrumpMode).toBe('seven');
    const allCardsBack = [
      ...convertedBack.hands[0],
      ...convertedBack.hands[1],
      ...convertedBack.hands[2],
      ...convertedBack.hands[3],
    ];
    expect(allCardsBack.some((c) => c.id === '7_clubs')).toBe(true);
    expect(allCardsBack.some((c) => c.id === '6_clubs')).toBe(false);
  });

  it('resolves individual AI difficulty per seat and supports Red vs Black team choice', () => {
    const base = createNewMatch(
      {
        playerTeamColor: 'black',
        aiSeatDifficulties: { 1: 'easy', 2: 'hard', 3: 'medium' },
      },
      seededRng(5)
    );
    expect(getAiDifficultyForSeat(base.settings, 1)).toBe('easy');
    expect(getAiDifficultyForSeat(base.settings, 2)).toBe('hard');
    expect(getAiDifficultyForSeat(base.settings, 3)).toBe('medium');

    const blackRu = getTeamDisplay('black', 'ru');
    expect(blackRu.teamAName).toBe('Чёрные');
    expect(blackRu.teamBName).toBe('Красные');

    const redEn = getTeamDisplay('red', 'en');
    expect(redEn.teamAName).toBe('Reds');
    expect(redEn.teamBName).toBe('Blacks');
  });
});

describe('v1.4.0 Rules: <=13 pts redeal, 4 Queens order/reshuffle, clear score, Eggs config, Blind/One-Eyed & B3 winner', () => {
  it('triggers lowPointsRedeal for <=13 pts on 8-card hand, and auto-skips in B3 (fourTableCards)', () => {
    const lowHands = {
      0: [
        createCard('clubs', '7'), // 0
        createCard('spades', '7'), // 0
        createCard('hearts', '7'), // 0
        createCard('diamonds', '7'), // 0
        createCard('clubs', '8'), // 0
        createCard('spades', '8'), // 0
        createCard('hearts', 'K'), // 4
        createCard('diamonds', 'K'), // 4  -> total = 8 pts (<= 13)
      ],
      1: [
        createCard('clubs', 'A'),
        createCard('spades', 'A'),
        createCard('hearts', 'A'),
        createCard('diamonds', 'A'),
        createCard('clubs', '9'),
        createCard('spades', '9'),
        createCard('hearts', '9'),
        createCard('diamonds', '9'),
      ],
      2: [
        createCard('clubs', '10'),
        createCard('spades', '10'),
        createCard('hearts', '10'),
        createCard('diamonds', '10'),
        createCard('clubs', 'K'),
        createCard('spades', 'K'),
        createCard('hearts', '8'),
        createCard('diamonds', '8'),
      ],
      3: [
        createCard('clubs', 'Q'),
        createCard('spades', 'Q'),
        createCard('hearts', 'Q'),
        createCard('clubs', 'J'),
        createCard('spades', 'J'),
        createCard('hearts', 'J'),
        createCard('diamonds', 'J'),
        createCard('diamonds', 'Q'),
      ],
    };

    expect(findLowPointsHand(lowHands, 13)).toEqual({ seat: 0, points: 8 });

    const base = createNewMatch(
      { redealUnder13Points: true, fourQueensRule: 'off', allowSingleTrumpSwap: false },
      seededRng(77)
    );

    // Normal openTop deal triggers lowPointsRedeal
    const openTopChecked = enterDealChecksOrPlay({
      ...base,
      hands: lowHands,
      lastRevealStyle: 'openTop',
      trumpSuit: 'hearts',
    });
    expect(openTopChecked.phase).toBe('dealCheck');
    expect(openTopChecked.dealCheck?.kind).toBe('lowPointsRedeal');
    expect(openTopChecked.dealCheck?.seat).toBe(0);
    expect(openTopChecked.dealCheck?.handPoints).toBe(8);

    // B3 (fourTableCards) MUST auto-skip low-points redeal
    const b3Skipped = enterDealChecksOrPlay({
      ...base,
      hands: lowHands,
      lastRevealStyle: 'fourTableCards',
      trumpSuit: 'hearts',
    });
    expect(b3Skipped.phase).toBe('playing');
    expect(b3Skipped.dealCheck).toBeNull();
  });

  it('handles 4 Queens: autoReshuffle triggers redeal; orderGame prompts human and losing 1 trick loses 4 pts immediately', () => {
    const fourQueensHands = {
      0: [
        createCard('clubs', 'Q'),
        createCard('spades', 'Q'),
        createCard('hearts', 'Q'),
        createCard('diamonds', 'Q'),
        createCard('clubs', 'A'),
        createCard('spades', 'A'),
        createCard('hearts', '8'),
        createCard('diamonds', '8'),
      ],
      1: [
        createCard('clubs', '7'),
        createCard('hearts', 'A'),
        createCard('hearts', '10'),
        createCard('hearts', 'K'),
        createCard('hearts', '9'),
        createCard('hearts', '7'),
        createCard('clubs', 'J'),
        createCard('spades', 'J'),
      ],
      2: [
        createCard('diamonds', 'A'),
        createCard('diamonds', '10'),
        createCard('diamonds', 'K'),
        createCard('diamonds', '9'),
        createCard('diamonds', '7'),
        createCard('clubs', '10'),
        createCard('spades', '10'),
        createCard('hearts', 'J'),
      ],
      3: [
        createCard('clubs', 'K'),
        createCard('clubs', '9'),
        createCard('clubs', '8'),
        createCard('spades', 'K'),
        createCard('spades', '9'),
        createCard('spades', '8'),
        createCard('spades', '7'),
        createCard('diamonds', 'J'),
      ],
    };

    expect(findFourQueensHolder(fourQueensHands)).toBe(0);

    // 1) autoReshuffle mode
    const autoBase = createNewMatch(
      { redealUnder13Points: false, fourQueensRule: 'autoReshuffle', allowSingleTrumpSwap: false },
      seededRng(50)
    );
    const autoState = enterDealChecksOrPlay({
      ...autoBase,
      hands: fourQueensHands,
      trumpSuit: 'hearts',
    });
    expect(autoState.phase).toBe('dealCheck');
    expect(autoState.dealCheck?.kind).toBe('fourQueensAutoRedeal');

    // 2) orderGame mode -> human prompt -> accept order -> lose 1 trick -> immediate -4 pts
    const orderBase = createNewMatch(
      {
        redealUnder13Points: false,
        fourQueensRule: 'orderGame',
        allowSingleTrumpSwap: false,
        scoringMode: 'penalty',
        catchQueenOfClubsRule: false,
      },
      seededRng(51)
    );
    let state = enterDealChecksOrPlay({
      ...orderBase,
      hands: fourQueensHands,
      trumpSuit: 'hearts',
      trumpChooserSeat: 0,
      currentTurn: 0,
      trickLeader: 0,
    });
    expect(state.phase).toBe('dealCheck');
    expect(state.dealCheck?.kind).toBe('fourQueensHumanPrompt');

    // Accept Order Game
    state = acceptFourQueensOrder(state);
    expect(state.phase).toBe('playing');
    expect(state.orderedFourQueensTeam).toBe('A');

    // Play a trick where seat 1 (Team B) wins with ♣7 over seat 0's ♥8
    state = playCard(state, 0, '8_hearts');
    state = playCard(state, 1, '7_clubs');
    state = playCard(state, 2, 'J_hearts');
    state = playCard(state, 3, 'J_diamonds');
    expect(state.phase).toBe('trickComplete');

    const ended = collectCompletedTrick(state);
    expect(ended.phase).toBe('roundOver');
    expect(ended.lastRoundSummary?.reason).toBe('fourQueensFailed');
    expect(ended.teamAScore).toBe(4); // Team A ordered 4 Queens & failed -> +4 penalty pts
    expect(ended.teamBScore).toBe(0);

    // Verify redealCurrentRound resets cleanly on reshuffle choice
    const reshuffled = redealCurrentRound(
      enterDealChecksOrPlay({
        ...orderBase,
        hands: fourQueensHands,
        trumpSuit: 'hearts',
      }),
      seededRng(52)
    );
    expect(['chooseFirstTrump', 'dealCheck']).toContain(reshuffled.phase);
  });

  it('shutoutRule clearOpponentScore resets opponent win score or round winner penalty score to 0 on 120:0', () => {
    const winClear = evaluateRoundOutcome({
      roundNumber: 4,
      teamAPoints: 120,
      teamBPoints: 0,
      teamATricks: 8,
      teamBTricks: 0,
      teamAScore: 4,
      teamBScore: 8,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'win',
      shutoutRule: 'clearOpponentScore',
    });
    expect(winClear.summary.reason).toBe('clearScore');
    expect(winClear.summary.clearedScoreTeam).toBe('B');
    expect(winClear.nextTeamAScore).toBe(4);
    expect(winClear.nextTeamBScore).toBe(0);

    const penClear = evaluateRoundOutcome({
      roundNumber: 4,
      teamAPoints: 120,
      teamBPoints: 0,
      teamATricks: 8,
      teamBTricks: 0,
      teamAScore: 8,
      teamBScore: 6,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'penalty',
      shutoutRule: 'clearOpponentScore',
    });
    expect(penClear.summary.reason).toBe('clearScore');
    expect(penClear.summary.clearedScoreTeam).toBe('A');
    expect(penClear.nextTeamAScore).toBe(0);
    expect(penClear.nextTeamBScore).toBe(6);
  });

  it('supports configurable 60:60 Eggs (titleOnly vs carryPlus2)', () => {
    const titleOnly = evaluateRoundOutcome({
      roundNumber: 2,
      teamAPoints: 60,
      teamBPoints: 60,
      teamATricks: 4,
      teamBTricks: 4,
      teamAScore: 2,
      teamBScore: 4,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      hadEggsInCurrentGame: false,
      matchScoreLimit: 12,
      scoringMode: 'win',
      eggsRule: 'titleOnly',
    });
    expect(titleOnly.summary.reason).toBe('eggs');
    expect(titleOnly.nextPendingEggsBonus).toBe(0);
    expect(titleOnly.nextHadEggsInCurrentGame).toBe(true);

    const carry = evaluateRoundOutcome({
      roundNumber: 2,
      teamAPoints: 60,
      teamBPoints: 60,
      teamATricks: 4,
      teamBTricks: 4,
      teamAScore: 2,
      teamBScore: 4,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      hadEggsInCurrentGame: false,
      matchScoreLimit: 12,
      scoringMode: 'win',
      eggsRule: 'carryPlus2',
    });
    expect(carry.summary.reason).toBe('eggs');
    expect(carry.nextPendingEggsBonus).toBe(2);
    expect(carry.nextHadEggsInCurrentGame).toBe(true);
  });

  it('assigns Слепые (blind) on 12:0 / 14:0 and Одноглазые (oneEyed) on 12:2 / 14:2', () => {
    // 12:0 -> blind
    const blind12 = evaluateRoundOutcome({
      roundNumber: 4,
      teamAPoints: 70,
      teamBPoints: 50,
      teamATricks: 5,
      teamBTricks: 3,
      teamAScore: 10,
      teamBScore: 0,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'win',
    });
    expect(blind12.summary.gameWinner).toBe('A');
    expect(blind12.summary.gameEndTitle).toBe('blind');
    expect(blind12.summary.wonWithTails).toBe(false);

    // 14:0 -> blind + wonWithTails
    const blind14 = evaluateRoundOutcome({
      roundNumber: 4,
      teamAPoints: 95,
      teamBPoints: 25,
      teamATricks: 6,
      teamBTricks: 2,
      teamAScore: 10,
      teamBScore: 0,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'win',
    });
    expect(blind14.summary.gameWinner).toBe('A');
    expect(blind14.summary.gameEndTitle).toBe('blind');
    expect(blind14.summary.wonWithTails).toBe(true);

    // 12:2 -> oneEyed
    const oneEyed12 = evaluateRoundOutcome({
      roundNumber: 4,
      teamAPoints: 70,
      teamBPoints: 50,
      teamATricks: 5,
      teamBTricks: 3,
      teamAScore: 2,
      teamBScore: 10,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'penalty',
    });
    expect(oneEyed12.summary.gameWinner).toBe('A');
    expect(oneEyed12.summary.gameEndTitle).toBe('oneEyed');
    expect(oneEyed12.summary.wonWithTails).toBe(false);

    // 14:2 -> oneEyed + wonWithTails
    const oneEyed14 = evaluateRoundOutcome({
      roundNumber: 4,
      teamAPoints: 95,
      teamBPoints: 25,
      teamATricks: 6,
      teamBTricks: 2,
      teamAScore: 2,
      teamBScore: 10,
      teamAGamesWon: 0,
      teamBGamesWon: 0,
      pendingEggsBonus: 0,
      matchScoreLimit: 12,
      scoringMode: 'penalty',
    });
    expect(oneEyed14.summary.gameWinner).toBe('A');
    expect(oneEyed14.summary.gameEndTitle).toBe('oneEyed');
    expect(oneEyed14.summary.wonWithTails).toBe(true);
  });

  it('B3 (4 Table Cards): plays the 4 open cards as Trick #1, leaves 7 cards each, and reshuffles if ♣6 catches opposing ♣Q', () => {
    // 1) User's exact example: 1st = ♠9, 2nd = ♥9, 3rd = ♥K, 4th = ♠8 -> Spades trump, Seat 0 wins Trick #1
    const revealed = [
      { seat: 0 as Seat, card: createCard('spades', '9') },
      { seat: 1 as Seat, card: createCard('hearts', '9') },
      { seat: 2 as Seat, card: createCard('hearts', 'K') },
      { seat: 3 as Seat, card: createCard('spades', '8') },
    ];
    const suit = decideTrumpFromFourCards(revealed, 'six');
    expect(suit).toBe('spades');
    expect(getFourCardsWinningSeat(revealed, suit!, 'six')).toBe(0);

    // 2) Full B3 deal leaves 7 cards per hand and credits Trick #1
    const rng = seededRng(88);
    let b3 = startNextRound(
      {
        ...createNewMatch(
          { topTrumpMode: 'six', allowSingleTrumpSwap: false, fourQueensRule: 'off' },
          rng
        ),
        phase: 'roundOver',
      },
      rng
    );
    b3 = startTrumpReveal(b3, 'fourTableCards', rng);
    // Advance until all 4 cards are revealed and decided (re-rolling if ♣6 catches ♣Q)
    let guard = 0;
    while (b3.phase === 'revealingTrump' && !b3.trumpReveal?.decidedTrump && guard < 40) {
      b3 = advanceTrumpReveal(b3, rng);
      guard++;
    }
    expect(b3.trumpReveal?.decidedTrump).not.toBeNull();
    const expectedWinner = getFourCardsWinningSeat(
      b3.trumpReveal!.revealedCards,
      b3.trumpReveal!.decidedTrump!,
      'six'
    );
    const finalized = finalizeTrumpReveal(b3);
    expect(finalized.phase).toBe('playing');
    expect(finalized.hands[0]).toHaveLength(7);
    expect(finalized.hands[1]).toHaveLength(7);
    expect(finalized.hands[2]).toHaveLength(7);
    expect(finalized.hands[3]).toHaveLength(7);
    expect(finalized.playedCards).toHaveLength(4);
    expect(finalized.teamATricks + finalized.teamBTricks).toBe(1);
    expect(finalized.currentTurn).toBe(expectedWinner);

    // 3) ♣6 catching opposing ♣Q on the 4 table cards triggers reshuffle
    const rest = createDeck('six').filter(
      (c) => !['9_spades', 'Q_clubs', '8_hearts', '6_clubs'].includes(c.id)
    );
    const craftedDeck = [
      createCard('spades', '9'),
      ...rest.slice(0, 7),
      createCard('clubs', 'Q'), // seat 1 (Team B)
      ...rest.slice(7, 14),
      createCard('clubs', '6'), // seat 2 (Team A) catches seat 1's ♣Q!
      ...rest.slice(14, 21),
      createCard('hearts', '8'),
      ...rest.slice(21, 28),
    ];
    let catchState = startTrumpReveal(
      { ...b3, phase: 'chooseRevealStyle', trumpChooserSeat: 0, roundTopTrumpMode: 'six' },
      'fourTableCards',
      rng
    );
    catchState = {
      ...catchState,
      trumpReveal: {
        ...catchState.trumpReveal!,
        deck: craftedDeck,
        revealedCards: [{ seat: 0, card: craftedDeck[0] }],
        nextDeckIndex: 8,
        partialHands: { 0: craftedDeck.slice(1, 8), 1: [], 2: [], 3: [] },
        decidedTrump: null,
        needsRedeal: false,
        redealReason: null,
      },
    };
    catchState = advanceTrumpReveal(catchState, rng);
    catchState = advanceTrumpReveal(catchState, rng);
    catchState = advanceTrumpReveal(catchState, rng);
    expect(catchState.trumpReveal?.needsRedeal).toBe(true);
    expect(catchState.trumpReveal?.redealReason).toBe('queenCaughtOnTable');
  });
});



