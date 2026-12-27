import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CardBack, PlayingCard } from '../components/PlayingCard';
import { RoundSummaryModal } from '../components/RoundSummaryModal';
import { ScoreboardBar } from '../components/ScoreboardBar';
import { SessionEndModal } from '../components/SessionEndModal';
import { SettingsModal } from '../components/SettingsModal';
import {
  chooseAiCard,
  chooseAiSuitFromHand,
  chooseAiTrumpRevealStyle,
} from '../game/ai';
import {
  acceptFourQueensOrder,
  acceptHumanGiveTrumpToPartner,
  advanceTrumpReveal,
  beginPickReturnCard,
  collectCompletedTrick,
  completeHumanReturnCardSwap,
  confirmDealCheck,
  continueAfterSwapResult,
  declineTrumpSwap,
  finalizeTrumpReveal,
  pickBlindThreeTrump,
  playCard,
  redealCurrentRound,
  selectFirstTrump,
  startNextRound,
  startTrumpReveal,
} from '../game/engine';
import {
  createCard,
  getAllowedRevealStyles,
  getAiDifficultyForSeat,
  getFourCardsWinningSeat,
  getLegalMoves,
  getLegalSwapReturnCards,
  isSeatTrumpOwner,
  SUITS,
} from '../game/rules';
import { getTeamDisplay } from '../game/teamDisplay';
import {
  AiSpeed,
  GameSettings,
  GameState,
  Seat,
  Suit,
  TrickPlay,
  TrumpRevealStyle,
} from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE, useTableLayout } from '../theme/layout';

const BOT_DELAY_MS: Record<AiSpeed, number> = {
  fast: 340,
  normal: 680,
  relaxed: 1080,
};

const TRICK_SWEEP_MS: Record<AiSpeed, number> = {
  fast: 900,
  normal: 1450,
  relaxed: 2100,
};

const REVEAL_STEP_MS: Record<AiSpeed, number> = {
  fast: 650,
  normal: 1050,
  relaxed: 1450,
};

const SUIT_GLYPH: Record<Suit, string> = {
  clubs: '♣\uFE0E',
  spades: '♠\uFE0E',
  hearts: '♥\uFE0E',
  diamonds: '♦\uFE0E',
};

function isRedSuit(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

function triggerLightHaptic(): void {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

interface GameTableScreenProps {
  state: GameState;
  onUpdateState: (updater: (prev: GameState) => GameState) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onBackToMenu: () => void;
  onRequestNewGame: () => void;
}

export const GameTableScreen: React.FC<GameTableScreenProps> = ({
  state,
  onUpdateState,
  onUpdateSettings,
  onBackToMenu,
  onRequestNewGame,
}) => {
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [sessionEndVisible, setSessionEndVisible] = useState(false);
  const [pendingAiTrump, setPendingAiTrump] = useState<{
    phase: 'chooseFirstTrump' | 'blindThree';
    roundNumber: number;
    chooserSeat: Seat;
    suit: Suit;
  } | null>(null);

  const layout = useTableLayout();
  const lang = state.settings.language;
  const t = TRANSLATIONS[lang];
  const teams = getTeamDisplay(state.settings.playerTeamColor, lang);
  const faceStyle = state.settings.cardFaceStyle;
  const backStyle = state.settings.cardBackStyle;

  const isHumanTurn = state.phase === 'playing' && state.currentTurn === 0;
  const isPickingSwapReturn =
    state.phase === 'trumpSwap' &&
    state.trumpSwap?.step === 'humanPickReturnCard';
  const humanCanLeadTrump = isSeatTrumpOwner(0, state.trumpChooserSeat);

  // Active AI trump announcement that matches the current state (waiting for user tap)
  const activeAiTrumpAnnouncement = useMemo(() => {
    if (!pendingAiTrump) return null;
    if (pendingAiTrump.roundNumber !== state.roundNumber) return null;
    if (
      pendingAiTrump.phase === 'chooseFirstTrump' &&
      state.phase === 'chooseFirstTrump' &&
      state.trumpChooserSeat === pendingAiTrump.chooserSeat &&
      state.trumpChooserSeat !== 0
    ) {
      return pendingAiTrump;
    }
    if (
      pendingAiTrump.phase === 'blindThree' &&
      state.phase === 'revealingTrump' &&
      state.trumpReveal?.style === 'blindThree' &&
      state.trumpReveal.awaitingSuitChoice &&
      state.trumpReveal.chooserSeat === pendingAiTrump.chooserSeat &&
      state.trumpReveal.chooserSeat !== 0
    ) {
      return pendingAiTrump;
    }
    return null;
  }, [
    pendingAiTrump,
    state.phase,
    state.roundNumber,
    state.trumpChooserSeat,
    state.trumpReveal,
  ]);

  const playableIds = useMemo(() => {
    if (isPickingSwapReturn) {
      const legal = getLegalSwapReturnCards(
        state.hands[0],
        state.trumpSuit,
        state.roundTopTrumpMode
      );
      return new Set(legal.map((c) => c.id));
    }
    if (!isHumanTurn) return new Set<string>();
    const legal = getLegalMoves(
      state.hands[0],
      state.currentTrick,
      state.trumpSuit,
      state.roundTopTrumpMode,
      humanCanLeadTrump
    );
    return new Set(legal.map((c) => c.id));
  }, [
    isHumanTurn,
    isPickingSwapReturn,
    humanCanLeadTrump,
    state.hands,
    state.currentTrick,
    state.trumpSuit,
    state.roundTopTrumpMode,
  ]);

  // 1. Round 1 AI ♣J trump choice: compute choice and hold announcement until user taps anywhere
  useEffect(() => {
    if (state.phase !== 'chooseFirstTrump' || state.trumpChooserSeat === 0) return;
    if (activeAiTrumpAnnouncement) return;
    const timer = setTimeout(() => {
      const seat = state.trumpChooserSeat;
      const seatDiff = getAiDifficultyForSeat(state.settings, seat);
      const suit = chooseAiSuitFromHand(
        state.hands[seat],
        state.roundTopTrumpMode,
        seatDiff
      );
      setPendingAiTrump({
        phase: 'chooseFirstTrump',
        roundNumber: state.roundNumber,
        chooserSeat: seat,
        suit,
      });
    }, 280);
    return () => clearTimeout(timer);
  }, [
    state.phase,
    state.roundNumber,
    state.trumpChooserSeat,
    state.hands,
    state.roundTopTrumpMode,
    state.settings,
    activeAiTrumpAnnouncement,
  ]);

  // 2. Round 2+ AI picks among enabled reveal styles (then enters revealingTrump which pauses for tap)
  useEffect(() => {
    if (state.phase !== 'chooseRevealStyle' || state.trumpChooserSeat === 0) return;
    const timer = setTimeout(() => {
      onUpdateState((prev) => {
        if (prev.phase !== 'chooseRevealStyle' || prev.trumpChooserSeat === 0) {
          return prev;
        }
        const style = chooseAiTrumpRevealStyle(
          Math.random,
          prev.settings.allowBlindThree,
          prev.settings.allowFourTableCards
        );
        return startTrumpReveal(prev, style);
      });
    }, 320);
    return () => clearTimeout(timer);
  }, [state.phase, state.trumpChooserSeat, onUpdateState]);

  // 3. Trump reveal progression:
  //    - Style 2 (AI blind 3): compute suit and HOLD announcement until user taps anywhere
  //    - Style 1 & 3: flip intermediate cards onto table, then STOP once decidedTrump or needsRedeal (NO auto-start!)
  useEffect(() => {
    if (state.phase !== 'revealingTrump' || !state.trumpReveal) return;
    const reveal = state.trumpReveal;

    // Style 2: Blind 3
    if (reveal.style === 'blindThree' && reveal.awaitingSuitChoice) {
      if (reveal.chooserSeat === 0) return;
      if (activeAiTrumpAnnouncement) return;
      const timer = setTimeout(() => {
        const seat = reveal.chooserSeat;
        const seatDiff = getAiDifficultyForSeat(state.settings, seat);
        const suit = chooseAiSuitFromHand(
          reveal.blindHand,
          state.roundTopTrumpMode,
          seatDiff
        );
        setPendingAiTrump({
          phase: 'blindThree',
          roundNumber: state.roundNumber,
          chooserSeat: seat,
          suit,
        });
      }, 320);
      return () => clearTimeout(timer);
    }

    // Never auto-start or auto-reshuffle once a trump is decided or reshuffle is triggered — wait for user tap!
    if (reveal.decidedTrump || reveal.needsRedeal) {
      return;
    }

    // Only flip the next intermediate card (e.g. card #2/#3 in Open Top, or players #2-#4 in 4 Table Cards)
    const timer = setTimeout(() => {
      onUpdateState((prev) => advanceTrumpReveal(prev));
    }, REVEAL_STEP_MS[state.settings.aiSpeed]);

    return () => clearTimeout(timer);
  }, [
    state.phase,
    state.roundNumber,
    state.roundTopTrumpMode,
    state.settings,
    state.trumpReveal?.style,
    state.trumpReveal?.chooserSeat,
    state.trumpReveal?.revealedCards.length,
    state.trumpReveal?.decidedTrump,
    state.trumpReveal?.needsRedeal,
    state.trumpReveal?.redealCount,
    state.trumpReveal?.awaitingSuitChoice,
    activeAiTrumpAnnouncement,
    onUpdateState,
  ]);

  // 4. Bot trick play scheduler
  useEffect(() => {
    if (state.phase !== 'playing' || state.currentTurn === 0) return;

    const timer = setTimeout(() => {
      onUpdateState((prev) => {
        if (prev.phase !== 'playing' || prev.currentTurn === 0) return prev;
        const chosen = chooseAiCard(prev, prev.currentTurn);
        return playCard(prev, prev.currentTurn, chosen.id);
      });
    }, BOT_DELAY_MS[state.settings.aiSpeed]);

    return () => clearTimeout(timer);
  }, [
    state.phase,
    state.currentTurn,
    state.currentTrick.length,
    state.settings.aiSpeed,
    onUpdateState,
  ]);

  // 5. Auto-sweep normal completed tricks, EXCEPT when ♣Q was caught (hold until tap anywhere so user sees it!)
  const isQueenCatchHold =
    state.phase === 'trickComplete' &&
    state.settings.catchQueenOfClubsRule &&
    Boolean(state.lastCompletedTrick?.caughtQueenOfClubs);

  useEffect(() => {
    if (state.phase !== 'trickComplete' || isQueenCatchHold) return;
    const timer = setTimeout(() => {
      onUpdateState((prev) => collectCompletedTrick(prev));
    }, TRICK_SWEEP_MS[state.settings.aiSpeed]);
    return () => clearTimeout(timer);
  }, [
    state.phase,
    state.lastCompletedTrick,
    state.settings.aiSpeed,
    isQueenCatchHold,
    onUpdateState,
  ]);

  const handlePlayHumanCard = useCallback(
    (cardId: string) => {
      triggerLightHaptic();
      onUpdateState((prev) => {
        if (
          prev.phase === 'trumpSwap' &&
          prev.trumpSwap?.step === 'humanPickReturnCard'
        ) {
          return completeHumanReturnCardSwap(prev, cardId);
        }
        return playCard(prev, 0, cardId);
      });
    },
    [onUpdateState]
  );

  const handleGiveTrumpToPartner = useCallback(() => {
    triggerLightHaptic();
    onUpdateState((prev) => acceptHumanGiveTrumpToPartner(prev));
  }, [onUpdateState]);

  const handleAcceptPartnerTrump = useCallback(() => {
    triggerLightHaptic();
    onUpdateState((prev) => beginPickReturnCard(prev));
  }, [onUpdateState]);

  const handleDeclineSwap = useCallback(() => {
    triggerLightHaptic();
    onUpdateState((prev) => declineTrumpSwap(prev));
  }, [onUpdateState]);

  const handleContinueSwap = useCallback(() => {
    triggerLightHaptic();
    onUpdateState((prev) => continueAfterSwapResult(prev));
  }, [onUpdateState]);

  const handlePickFirstTrump = useCallback(
    (suit: Suit) => {
      triggerLightHaptic();
      onUpdateState((prev) => selectFirstTrump(prev, suit));
    },
    [onUpdateState]
  );

  const handlePickRevealStyle = useCallback(
    (style: TrumpRevealStyle) => {
      triggerLightHaptic();
      onUpdateState((prev) => startTrumpReveal(prev, style));
    },
    [onUpdateState]
  );

  const handlePickBlindTrump = useCallback(
    (suit: Suit) => {
      triggerLightHaptic();
      onUpdateState((prev) => pickBlindThreeTrump(prev, suit));
    },
    [onUpdateState]
  );

  const handleTapRevealContinue = useCallback(() => {
    triggerLightHaptic();
    onUpdateState((prev) => {
      if (prev.phase !== 'revealingTrump' || !prev.trumpReveal) return prev;
      if (prev.trumpReveal.decidedTrump) return finalizeTrumpReveal(prev);
      if (prev.trumpReveal.needsRedeal) return advanceTrumpReveal(prev);
      return prev;
    });
  }, [onUpdateState]);

  const handleConfirmAiTrump = useCallback(() => {
    if (!activeAiTrumpAnnouncement) return;
    triggerLightHaptic();
    const { phase, suit } = activeAiTrumpAnnouncement;
    setPendingAiTrump(null);
    onUpdateState((prev) => {
      if (phase === 'chooseFirstTrump') {
        return selectFirstTrump(prev, suit);
      }
      return pickBlindThreeTrump(prev, suit);
    });
  }, [activeAiTrumpAnnouncement, onUpdateState]);

  const handleConfirmDealCheck = useCallback(() => {
    triggerLightHaptic();
    onUpdateState((prev) => confirmDealCheck(prev));
  }, [onUpdateState]);

  const handleOrderFourQueens = useCallback(() => {
    triggerLightHaptic();
    onUpdateState((prev) => acceptFourQueensOrder(prev));
  }, [onUpdateState]);

  const handleRedealFourQueens = useCallback(() => {
    triggerLightHaptic();
    onUpdateState((prev) => redealCurrentRound(prev));
  }, [onUpdateState]);

  const handleSweepNow = useCallback(() => {
    triggerLightHaptic();
    onUpdateState((prev) =>
      prev.phase === 'trickComplete' ? collectCompletedTrick(prev) : prev
    );
  }, [onUpdateState]);

  // Unified tap-anywhere handler for EVERY paused announcement/reveal/swap/dealCheck/catch state
  const tapAnywhereAction = useMemo<(() => void) | null>(() => {
    if (activeAiTrumpAnnouncement) {
      return handleConfirmAiTrump;
    }
    if (
      state.phase === 'revealingTrump' &&
      state.trumpReveal &&
      (state.trumpReveal.decidedTrump !== null || state.trumpReveal.needsRedeal)
    ) {
      return handleTapRevealContinue;
    }
    if (
      state.phase === 'dealCheck' &&
      state.dealCheck &&
      state.dealCheck.kind !== 'fourQueensHumanPrompt'
    ) {
      return handleConfirmDealCheck;
    }
    if (state.phase === 'trumpSwap' && state.trumpSwap?.step === 'swapResult') {
      return handleContinueSwap;
    }
    if (isQueenCatchHold) {
      return handleSweepNow;
    }
    return null;
  }, [
    activeAiTrumpAnnouncement,
    handleConfirmAiTrump,
    state.phase,
    state.trumpReveal,
    state.dealCheck,
    state.trumpSwap,
    isQueenCatchHold,
    handleTapRevealContinue,
    handleConfirmDealCheck,
    handleContinueSwap,
    handleSweepNow,
  ]);

  const handleContinueAfterRound = useCallback(() => {
    triggerLightHaptic();
    onUpdateState((prev) => startNextRound(prev));
  }, [onUpdateState]);

  const handleNewSession = useCallback(() => {
    setSessionEndVisible(false);
    onRequestNewGame();
  }, [onRequestNewGame]);

  const handleOpenEndGame = useCallback(() => {
    setSessionEndVisible(true);
  }, []);

  const trickBySeat = useMemo(() => {
    const map: Partial<Record<Seat, TrickPlay>> = {};
    for (const p of state.currentTrick) {
      map[p.seat] = p;
    }
    return map;
  }, [state.currentTrick]);

  const winningSeatInTrick =
    state.phase === 'trickComplete' ? state.lastCompletedTrick?.winnerSeat : null;

  // Dynamic status banner text
  let statusBanner = t.yourTurn;
  let statusHighlight = isHumanTurn;

  if (activeAiTrumpAnnouncement) {
    statusBanner = t.revealDecidedBanner(
      t.suitNames[activeAiTrumpAnnouncement.suit]
    );
    statusHighlight = true;
  } else if (state.phase === 'dealCheck' && state.dealCheck) {
    const dc = state.dealCheck;
    if (dc.kind === 'lowPointsRedeal') {
      statusBanner = t.lowPointsRedealTitle(
        t.seatNames[dc.seat],
        dc.handPoints ?? 0
      );
      statusHighlight = true;
    } else if (dc.kind === 'fourQueensAutoRedeal') {
      statusBanner = t.fourQueensAutoRedealTitle(t.seatNames[dc.seat]);
      statusHighlight = true;
    } else if (dc.kind === 'fourQueensHumanPrompt') {
      statusBanner = t.fourQueensHumanTitle;
      statusHighlight = true;
    } else if (dc.kind === 'fourQueensAiDecision') {
      statusBanner = dc.aiOrdered
        ? t.fourQueensAiOrderedTitle(t.seatNames[dc.seat])
        : t.fourQueensAutoRedealTitle(t.seatNames[dc.seat]);
      statusHighlight = true;
    }
  } else if (state.phase === 'chooseFirstTrump') {
    statusBanner =
      state.trumpChooserSeat === 0
        ? t.firstTrumpYourTitle
        : t.firstTrumpAiBanner(t.seatNames[state.trumpChooserSeat]);
    statusHighlight = state.trumpChooserSeat === 0;
  } else if (state.phase === 'chooseRevealStyle') {
    statusBanner =
      state.trumpChooserSeat === 0
        ? t.chooseStyleYourTitle
        : t.chooseStyleAiBanner(t.seatNames[state.trumpChooserSeat]);
    statusHighlight = state.trumpChooserSeat === 0;
  } else if (state.phase === 'revealingTrump' && state.trumpReveal) {
    const rev = state.trumpReveal;
    if (rev.needsRedeal) {
      statusBanner =
        rev.redealReason === 'queenCaughtOnTable'
          ? t.revealRedealQueenCaughtBanner(state.roundTopTrumpMode)
          : rev.redealReason === 'queenOfClubs'
            ? t.revealRedealQueenBanner
            : rev.redealReason === 'topTrump'
              ? t.revealRedealTopTrumpBanner(state.roundTopTrumpMode)
              : t.revealRedealBanner;
      statusHighlight = true;
    } else if (rev.decidedTrump) {
      statusBanner = t.revealDecidedBanner(t.suitNames[rev.decidedTrump]);
      statusHighlight = true;
    } else if (rev.style === 'blindThree') {
      statusBanner =
        rev.chooserSeat === 0
          ? t.revealBlindYourTitle
          : t.revealBlindAiWait(t.seatNames[rev.chooserSeat]);
      statusHighlight = rev.chooserSeat === 0;
    } else {
      statusBanner = t.revealInProgress(
        t.seatNames[rev.chooserSeat],
        t.revealStyleTitle[rev.style]
      );
      statusHighlight = false;
    }
  } else if (state.phase === 'trumpSwap' && state.trumpSwap) {
    const swap = state.trumpSwap;
    if (swap.step === 'humanOffer') {
      statusBanner = t.swapHumanOfferTitle;
      statusHighlight = true;
    } else if (swap.step === 'partnerOffersHuman') {
      statusBanner = t.swapPartnerOfferTitle(t.seatNames[swap.giverSeat]);
      statusHighlight = true;
    } else if (swap.step === 'humanPickReturnCard') {
      statusBanner = t.swapPickReturnTitle;
      statusHighlight = true;
    } else if (swap.step === 'swapResult') {
      statusBanner = swap.revealCardsToHuman
        ? t.swapResultTeamATitle
        : t.swapResultOpponents(
            t.seatNames[swap.giverSeat],
            t.seatNames[swap.receiverSeat]
          );
      statusHighlight = swap.revealCardsToHuman;
    }
  } else if (state.phase === 'trickComplete' && state.lastCompletedTrick) {
    const trick = state.lastCompletedTrick;
    const winnerName = t.seatNames[trick.winnerSeat];
    if (state.settings.catchQueenOfClubsRule && trick.caughtQueenOfClubs) {
      statusBanner = t.queenCaughtBanner(winnerName, state.roundTopTrumpMode);
      statusHighlight = true;
    } else {
      statusBanner = state.settings.showPreliminaryRoundPoints
        ? t.trickWonBy(winnerName, trick.points)
        : t.trickWonNoPoints(winnerName);
      statusHighlight = trick.winnerTeam === 'A';
    }
  } else if (state.phase === 'playing' && state.currentTurn !== 0) {
    statusBanner = t.waitingFor(t.seatNames[state.currentTurn]);
    statusHighlight = false;
  }

  const isCompactLandscape = layout.isLandscape && !layout.isTablet;

  const renderOpponentBadge = (seat: Seat, align: 'center' | 'left' | 'right') => {
    const isActive =
      (state.phase === 'playing' && state.currentTurn === seat) ||
      ((state.phase === 'chooseFirstTrump' ||
        state.phase === 'chooseRevealStyle') &&
        state.trumpChooserSeat === seat);
    const isPartner = seat === 2;
    const count = state.hands[seat].length;
    const miniCount = Math.min(count, layout.isTablet ? 8 : 6);
    const horizontalCards = seat === 2;
    const inlinePartner = isPartner && isCompactLandscape;

    return (
      <View
        style={[
          styles.seatContainer,
          inlinePartner && styles.seatContainerInline,
          align === 'left' && { alignItems: 'flex-start' },
          align === 'right' && { alignItems: 'flex-end' },
        ]}
      >
        <View
          style={[
            styles.playerPill,
            isCompactLandscape && styles.playerPillSlim,
            isActive && styles.playerPillActive,
            {
              borderLeftWidth: 3,
              borderLeftColor: isPartner ? teams.teamAColor : teams.teamBColor,
            },
          ]}
        >
          <View
            style={[
              styles.teamDot,
              {
                backgroundColor: isPartner ? teams.teamAColor : teams.teamBColor,
              },
            ]}
          />
          <Text
            style={[
              styles.playerName,
              { fontSize: Math.round((isCompactLandscape ? 11 : 12) * layout.scale) },
            ]}
          >
            {t.seatNames[seat]}
          </Text>
        </View>

        {miniCount > 0 && (
          <View
            style={[
              horizontalCards ? styles.miniRow : styles.miniStack,
              inlinePartner
                ? { marginLeft: 8 }
                : { marginTop: horizontalCards ? 4 : 5 },
            ]}
          >
            {Array.from({ length: miniCount }).map((_, idx) => (
              <CardBack
                key={idx}
                width={layout.miniCardWidth}
                height={layout.miniCardHeight}
                backStyle={backStyle}
                style={
                  horizontalCards
                    ? idx > 0
                      ? { marginLeft: -Math.round(layout.miniCardWidth * 0.45) }
                      : undefined
                    : idx > 0
                      ? { marginTop: -Math.round(layout.miniCardHeight * 0.72) }
                      : undefined
                }
              />
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderTrickSlot = (seat: Seat, offsetStyle: object) => {
    const play = trickBySeat[seat];
    if (!play) return null;
    const isWinner = winningSeatInTrick === seat;
    return (
      <View style={[styles.trickCardWrap, offsetStyle]}>
        <PlayingCard
          card={play.card}
          trumpSuit={state.trumpSuit}
          topTrumpMode={state.roundTopTrumpMode}
          language={state.settings.language}
          faceStyle={faceStyle}
          width={layout.trickCardWidth}
          height={layout.trickCardHeight}
          highlighted={isWinner}
        />
      </View>
    );
  };

  const renderSuitPicker = (
    title: string,
    description: string,
    onPick: (suit: Suit) => void
  ) => (
    <View style={styles.promptPanel}>
      <Text style={styles.promptTitle}>{title}</Text>
      <Text style={styles.promptDesc}>{description}</Text>
      <View style={styles.suitGrid}>
        {SUITS.map((suit) => {
          const isRed = suit === 'hearts' || suit === 'diamonds';
          return (
            <Pressable
              key={suit}
              onPress={() => onPick(suit)}
              style={({ pressed }) => [
                styles.suitBtn,
                pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
              ]}
            >
              <Text
                style={[
                  styles.suitBtnGlyph,
                  { color: isRed ? '#FF6B73' : PALETTE.textPrimary },
                ]}
              >
                {SUIT_GLYPH[suit]}
              </Text>
              <Text style={styles.suitBtnLabel}>{t.suitNames[suit]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const renderCenterArena = () => {
    // AI chose trump (Round 1 ♣J or Round 2+ Blind 3) — hold cleanly until user taps anywhere
    if (activeAiTrumpAnnouncement) {
      const { phase, chooserSeat, suit } = activeAiTrumpAnnouncement;
      const chooserName = t.seatNames[chooserSeat];
      const titleText =
        phase === 'chooseFirstTrump'
          ? t.aiChoseFirstTrumpTitle(chooserName)
          : t.aiChoseBlindTrumpTitle(chooserName);

      return (
        <View style={styles.promptPanel}>
          <Text style={styles.promptTitle}>{titleText}</Text>
          <View style={styles.announcedSuitBox}>
            <Text
              style={[
                styles.announcedSuitGlyph,
                { color: isRedSuit(suit) ? '#FF6B73' : PALETTE.textPrimary },
              ]}
            >
              {SUIT_GLYPH[suit]}
            </Text>
            <Text style={styles.announcedSuitName}>{t.suitNames[suit]}</Text>
          </View>
        </View>
      );
    }

    // Phase: Round 1 ♣J human suit choice
    if (state.phase === 'chooseFirstTrump' && state.trumpChooserSeat === 0) {
      return renderSuitPicker(
        t.firstTrumpYourTitle,
        t.firstTrumpYourDesc,
        handlePickFirstTrump
      );
    }

    // Phase: Round 2+ human picks among enabled reveal styles
    if (state.phase === 'chooseRevealStyle' && state.trumpChooserSeat === 0) {
      const stylesList = getAllowedRevealStyles(state.settings);
      return (
        <View style={styles.promptPanel}>
          <Text style={styles.promptTitle}>{t.chooseStyleYourTitle}</Text>
          <Text style={styles.promptDesc}>{t.chooseStyleYourDesc}</Text>
          <View style={styles.styleButtons}>
            {stylesList.map((styleKey) => (
              <Pressable
                key={styleKey}
                onPress={() => handlePickRevealStyle(styleKey)}
                style={({ pressed }) => [
                  styles.styleChoiceBtn,
                  pressed && { opacity: 0.86 },
                ]}
              >
                <Text style={styles.styleChoiceTitle}>
                  {t.revealStyleTitle[styleKey]}
                </Text>
                <Text style={styles.styleChoiceDesc}>
                  {t.revealStyleDesc[styleKey]}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      );
    }

    // Phase: Revealing Trump
    if (state.phase === 'revealingTrump' && state.trumpReveal) {
      const rev = state.trumpReveal;

      // Style 2: Human chooses trump from their 3 blind cards
      if (rev.style === 'blindThree' && rev.awaitingSuitChoice && rev.chooserSeat === 0) {
        return renderSuitPicker(
          t.revealBlindYourTitle,
          t.revealBlindYourDesc,
          handlePickBlindTrump
        );
      }

      // Style 1: Open top card(s) (1..3 cards side by side, clean without obvious sub-labels)
      if (rev.style === 'openTop') {
        return (
          <View style={styles.promptPanel}>
            <Text style={styles.promptTitle}>
              {t.revealOpeningTitle(t.seatNames[rev.chooserSeat])}
            </Text>

            <View style={styles.revealCardsRow}>
              {rev.revealedCards.map((entry, idx) => {
                const isLast = idx === rev.revealedCards.length - 1;
                const isDecidingCard = rev.decidedTrump !== null && isLast;
                return (
                  <View key={`${entry.card.id}_${idx}`} style={styles.revealCardColumn}>
                    <PlayingCard
                      card={entry.card}
                      trumpSuit={rev.decidedTrump ?? 'clubs'}
                      topTrumpMode={state.roundTopTrumpMode}
                      language={state.settings.language}
                      faceStyle={faceStyle}
                      width={layout.trickCardWidth}
                      height={layout.trickCardHeight}
                      highlighted={isDecidingCard}
                      hideTrumpBadges={!rev.decidedTrump}
                    />
                  </View>
                );
              })}
            </View>

            {rev.decidedTrump && (
              <View style={styles.dominantCallout}>
                <Text
                  style={[
                    styles.dominantCalloutGlyph,
                    {
                      color: isRedSuit(rev.decidedTrump)
                        ? '#FF6B73'
                        : PALETTE.textPrimary,
                    },
                  ]}
                >
                  {SUIT_GLYPH[rev.decidedTrump]}
                </Text>
                <Text style={styles.dominantCalloutText}>
                  {t.revealDecidedBanner(t.suitNames[rev.decidedTrump])}
                </Text>
              </View>
            )}

            {rev.needsRedeal && (
              <View style={styles.redealCallout}>
                <Text style={styles.redealCalloutText}>
                  {rev.redealReason === 'queenOfClubs'
                    ? t.revealRedealQueenBanner
                    : rev.redealReason === 'topTrump'
                      ? t.revealRedealTopTrumpBanner(state.roundTopTrumpMode)
                      : t.revealRedealBanner}
                </Text>
              </View>
            )}
          </View>
        );
      }

      // Style 3: 4 sequential table cards with 1..4 deal order badges and single winning card highlight
      if (rev.style === 'fourTableCards') {
        const revBySeat: Partial<
          Record<Seat, { entry: (typeof rev.revealedCards)[number]; order: number }>
        > = {};
        rev.revealedCards.forEach((entry, idx) => {
          revBySeat[entry.seat] = { entry, order: idx + 1 };
        });

        const winningSeat =
          rev.decidedTrump !== null
            ? getFourCardsWinningSeat(
                rev.revealedCards,
                rev.decidedTrump,
                state.roundTopTrumpMode
              )
            : null;

        const renderRevSlot = (seat: Seat, offset: object) => {
          const item = revBySeat[seat];
          if (!item) return null;
          const { entry, order } = item;
          const isWinner = winningSeat !== null && seat === winningSeat;
          const isLoser = winningSeat !== null && seat !== winningSeat;

          return (
            <View
              style={[
                styles.trickCardWrap,
                offset,
                {
                  zIndex: isWinner ? 30 : order,
                  elevation: isWinner ? 12 : order,
                },
              ]}
            >
              <View style={styles.b3CardContainer}>
                <View
                  style={[
                    styles.b3OrderBadge,
                    order === 1 && styles.b3OrderBadgeFirst,
                    isWinner && styles.b3OrderBadgeWinner,
                  ]}
                >
                  <Text
                    style={[
                      styles.b3OrderText,
                      (order === 1 || isWinner) && styles.b3OrderTextDark,
                    ]}
                  >
                    {isWinner ? `${order} ★` : `${order}`}
                  </Text>
                </View>
                <PlayingCard
                  card={entry.card}
                  trumpSuit={rev.decidedTrump ?? 'clubs'}
                  topTrumpMode={state.roundTopTrumpMode}
                  language={state.settings.language}
                  faceStyle={faceStyle}
                  width={layout.trickCardWidth}
                  height={layout.trickCardHeight}
                  highlighted={isWinner}
                  playable={isWinner}
                  dimmed={isLoser}
                  hideTrumpBadges={!rev.decidedTrump}
                />
              </View>
            </View>
          );
        };

        return (
          <View style={styles.fourCardsWrap}>
            <View
              style={[
                styles.trickArena,
                { width: trickBoxWidth, height: trickBoxHeight },
              ]}
            >
              <View style={styles.trickRing} />
              {renderRevSlot(2, { transform: [{ translateY: -offsetY }] })}
              {renderRevSlot(1, { transform: [{ translateX: -offsetX }] })}
              {renderRevSlot(3, { transform: [{ translateX: offsetX }] })}
              {renderRevSlot(0, { transform: [{ translateY: offsetY }] })}
            </View>

            {rev.needsRedeal && (
              <View style={styles.redealCallout}>
                <Text style={styles.redealCalloutText}>
                  {rev.redealReason === 'queenCaughtOnTable'
                    ? t.revealRedealQueenCaughtBanner(state.roundTopTrumpMode)
                    : rev.redealReason === 'queenOfClubs'
                      ? t.revealRedealQueenBanner
                      : rev.redealReason === 'topTrump'
                        ? t.revealRedealTopTrumpBanner(state.roundTopTrumpMode)
                        : t.revealRedealBanner}
                </Text>
              </View>
            )}
          </View>
        );
      }
    }

    // Phase: Post-Deal Checks (<=13 points redeal & All 4 Queens order/reshuffle)
    if (state.phase === 'dealCheck' && state.dealCheck) {
      const dc = state.dealCheck;
      const fourQueens = [
        createCard('clubs', 'Q'),
        createCard('spades', 'Q'),
        createCard('hearts', 'Q'),
        createCard('diamonds', 'Q'),
      ];
      const miniW = Math.max(44, Math.round(layout.trickCardWidth * 0.78));
      const miniH = Math.round(miniW * 1.42);

      if (dc.kind === 'lowPointsRedeal') {
        return (
          <View style={styles.promptPanel}>
            <Text style={styles.promptTitle}>
              {t.lowPointsRedealTitle(t.seatNames[dc.seat], dc.handPoints ?? 0)}
            </Text>
          </View>
        );
      }

      if (dc.kind === 'fourQueensHumanPrompt') {
        return (
          <View style={styles.promptPanel}>
            <Text style={styles.promptTitle}>{t.fourQueensHumanTitle}</Text>
            <Text style={styles.promptDesc}>{t.fourQueensHumanDesc}</Text>
            <View style={styles.fourQueensRow}>
              {fourQueens.map((q) => (
                <PlayingCard
                  key={q.id}
                  card={q}
                  trumpSuit={state.trumpSuit}
                  topTrumpMode={state.roundTopTrumpMode}
                  language={state.settings.language}
                  faceStyle={faceStyle}
                  width={miniW}
                  height={miniH}
                  highlighted
                />
              ))}
            </View>
            <View style={styles.swapBtnRow}>
              <Pressable
                onPress={handleOrderFourQueens}
                style={({ pressed }) => [
                  styles.swapPrimaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={styles.swapPrimaryBtnText}>
                  {t.fourQueensOrderBtn}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleRedealFourQueens}
                style={({ pressed }) => [
                  styles.swapSecondaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={styles.swapSecondaryBtnText}>
                  {t.fourQueensReshuffleBtn}
                </Text>
              </Pressable>
            </View>
          </View>
        );
      }

      // fourQueensAutoRedeal or fourQueensAiDecision
      const titleText =
        dc.kind === 'fourQueensAiDecision' && dc.aiOrdered
          ? t.fourQueensAiOrderedTitle(t.seatNames[dc.seat])
          : t.fourQueensAutoRedealTitle(t.seatNames[dc.seat]);

      return (
        <View style={styles.promptPanel}>
          <Text style={styles.promptTitle}>{titleText}</Text>
          <View style={styles.fourQueensRow}>
            {fourQueens.map((q) => (
              <PlayingCard
                key={q.id}
                card={q}
                trumpSuit={state.trumpSuit}
                topTrumpMode={state.roundTopTrumpMode}
                language={state.settings.language}
                faceStyle={faceStyle}
                width={miniW}
                height={miniH}
                highlighted
              />
            ))}
          </View>
        </View>
      );
    }

    // Phase: Single-Trump Partner Swap («Отдача последнего козыря»)
    if (state.phase === 'trumpSwap' && state.trumpSwap) {
      const swap = state.trumpSwap;

      if (swap.step === 'humanOffer') {
        return (
          <View style={styles.promptPanel}>
            <Text style={styles.promptTitle}>{t.swapHumanOfferTitle}</Text>
            <Text style={styles.promptDesc}>{t.swapHumanOfferDesc}</Text>
            <PlayingCard
              card={swap.offeredTrump}
              trumpSuit={state.trumpSuit}
              topTrumpMode={state.roundTopTrumpMode}
              language={state.settings.language}
              faceStyle={faceStyle}
              width={layout.trickCardWidth}
              height={layout.trickCardHeight}
              highlighted
            />
            <View style={styles.swapBtnRow}>
              <Pressable
                onPress={handleGiveTrumpToPartner}
                style={({ pressed }) => [
                  styles.swapPrimaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={styles.swapPrimaryBtnText}>
                  {t.swapGiveToPartnerBtn}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleDeclineSwap}
                style={({ pressed }) => [
                  styles.swapSecondaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={styles.swapSecondaryBtnText}>{t.swapKeepBtn}</Text>
              </Pressable>
            </View>
          </View>
        );
      }

      if (swap.step === 'partnerOffersHuman') {
        return (
          <View style={styles.promptPanel}>
            <Text style={styles.promptTitle}>
              {t.swapPartnerOfferTitle(t.seatNames[swap.giverSeat])}
            </Text>
            <Text style={styles.promptDesc}>{t.swapPartnerOfferDesc}</Text>
            <CardBack
              width={layout.trickCardWidth}
              height={layout.trickCardHeight}
              backStyle={backStyle}
            />
            <View style={styles.swapBtnRow}>
              <Pressable
                onPress={handleAcceptPartnerTrump}
                style={({ pressed }) => [
                  styles.swapPrimaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={styles.swapPrimaryBtnText}>
                  {t.swapTakeTrumpBtn}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleDeclineSwap}
                style={({ pressed }) => [
                  styles.swapSecondaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={styles.swapSecondaryBtnText}>
                  {t.swapDeclineBtn}
                </Text>
              </Pressable>
            </View>
          </View>
        );
      }

      if (swap.step === 'humanPickReturnCard') {
        return (
          <View style={styles.promptPanel}>
            <Text style={styles.promptTitle}>{t.swapPickReturnTitle}</Text>
            <Text style={styles.promptDesc}>{t.swapPickReturnDesc}</Text>
            <Pressable
              onPress={handleDeclineSwap}
              style={({ pressed }) => [
                styles.swapSecondaryBtn,
                { marginTop: 4, paddingHorizontal: 20 },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={styles.swapSecondaryBtnText}>{t.swapDeclineBtn}</Text>
            </Pressable>
          </View>
        );
      }

      if (swap.step === 'swapResult') {
        if (swap.revealCardsToHuman && swap.returnedCard) {
          const humanGave = swap.giverSeat === 0 ? swap.offeredTrump : swap.returnedCard;
          const humanGot = swap.giverSeat === 0 ? swap.returnedCard : swap.offeredTrump;
          return (
            <View style={styles.promptPanel}>
              <Text style={styles.promptTitle}>{t.swapResultTeamATitle}</Text>
              <View style={styles.revealCardsRow}>
                <View style={styles.revealCardColumn}>
                  <Text style={styles.revealCardIndex}>{t.swapGaveLabel}</Text>
                  <PlayingCard
                    card={humanGave}
                    trumpSuit={state.trumpSuit}
                    topTrumpMode={state.roundTopTrumpMode}
                    language={state.settings.language}
                    faceStyle={faceStyle}
                    width={layout.trickCardWidth}
                    height={layout.trickCardHeight}
                  />
                </View>
                <View style={styles.revealCardColumn}>
                  <Text style={styles.revealCardIndex}>{t.swapReceivedLabel}</Text>
                  <PlayingCard
                    card={humanGot}
                    trumpSuit={state.trumpSuit}
                    topTrumpMode={state.roundTopTrumpMode}
                    language={state.settings.language}
                    faceStyle={faceStyle}
                    width={layout.trickCardWidth}
                    height={layout.trickCardHeight}
                    highlighted
                  />
                </View>
              </View>
            </View>
          );
        }

        return (
          <View style={styles.promptPanel}>
            <Text style={styles.promptTitle}>
              {t.swapResultOpponents(
                t.seatNames[swap.giverSeat],
                t.seatNames[swap.receiverSeat]
              )}
            </Text>
            <View style={styles.revealCardsRow}>
              <CardBack
                width={Math.round(layout.trickCardWidth * 0.82)}
                height={Math.round(layout.trickCardHeight * 0.82)}
                backStyle={backStyle}
              />
              <CardBack
                width={Math.round(layout.trickCardWidth * 0.82)}
                height={Math.round(layout.trickCardHeight * 0.82)}
                backStyle={backStyle}
              />
            </View>
          </View>
        );
      }
    }

    // Default: Trick play arena with persistent Dominant Suit center watermark
    return (
      <Pressable
        onPress={handleSweepNow}
        style={[
          styles.trickArena,
          { width: trickBoxWidth, height: trickBoxHeight },
        ]}
      >
        <View style={styles.trickRing}>
          <View pointerEvents="none" style={styles.watermarkWrap}>
            <Text
              style={[
                styles.watermarkGlyph,
                isCompactLandscape && styles.watermarkGlyphSlim,
                {
                  color: isRedSuit(state.trumpSuit)
                    ? 'rgba(255, 107, 115, 0.24)'
                    : 'rgba(246, 223, 152, 0.22)',
                },
              ]}
            >
              {SUIT_GLYPH[state.trumpSuit]}
            </Text>
            <Text style={styles.watermarkLabel}>
              {t.dominantSuitLabel.toUpperCase()}
            </Text>
          </View>
        </View>
        {renderTrickSlot(2, { transform: [{ translateY: -offsetY }] })}
        {renderTrickSlot(1, { transform: [{ translateX: -offsetX }] })}
        {renderTrickSlot(3, { transform: [{ translateX: offsetX }] })}
        {renderTrickSlot(0, { transform: [{ translateY: offsetY }] })}
      </Pressable>
    );
  };

  const trickBoxWidth = Math.round(
    layout.trickCardWidth * (isCompactLandscape ? 2.45 : 2.65)
  );
  const trickBoxHeight = Math.round(
    layout.trickCardHeight * (isCompactLandscape ? 1.56 : 2.05)
  );
  const offsetX = Math.round(
    layout.trickCardWidth * (isCompactLandscape ? 0.72 : 0.76)
  );
  const offsetY = Math.round(
    layout.trickCardHeight * (isCompactLandscape ? 0.24 : 0.42)
  );

  const trumpPending =
    (state.phase === 'chooseFirstTrump' && !activeAiTrumpAnnouncement) ||
    state.phase === 'chooseRevealStyle' ||
    (state.phase === 'revealingTrump' &&
      !state.trumpReveal?.decidedTrump &&
      !activeAiTrumpAnnouncement);

  const displayedTrumpSuit = activeAiTrumpAnnouncement
    ? activeAiTrumpAnnouncement.suit
    : state.phase === 'revealingTrump' && state.trumpReveal?.decidedTrump
      ? state.trumpReveal.decidedTrump
      : state.trumpSuit;

  const hideHandTrumpBadges = trumpPending;

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={
        layout.isLandscape
          ? ['left', 'right']
          : ['top', 'bottom', 'left', 'right']
      }
    >
      {/* Top Scoreboard HUD (always interactive even while tap-anywhere overlay is active) */}
      <View style={styles.hudBarWrap}>
        <ScoreboardBar
          state={state}
          layout={layout}
          onBackToMenu={onBackToMenu}
          onOpenSettings={() => setSettingsVisible(true)}
          onEndGame={handleOpenEndGame}
        />
      </View>

      {/* Main Play Area (Table + Hand) with full-screen Tap-Anywhere Overlay when paused */}
      <View style={styles.playArea}>
        {/* Felt Table Surface */}
        <View
          style={[
            styles.tableOuter,
            isCompactLandscape && styles.tableOuterSlim,
            { maxWidth: layout.tableMaxWidth },
          ]}
        >
          <View
            style={[
              styles.tableFelt,
              isCompactLandscape && styles.tableFeltSlim,
            ]}
          >
            <View pointerEvents="none" style={styles.feltInnerBorder} />

            {/* On-Field Trump & Eggs Badges (top-left of felt, keeping top HUD clean) */}
            <View pointerEvents="none" style={styles.feltTopBadges}>
              <View
                style={[
                  styles.feltTrumpChip,
                  !trumpPending && styles.feltTrumpChipActive,
                ]}
              >
                {trumpPending ? (
                  <Text style={styles.feltTrumpText}>{t.trump}: ?</Text>
                ) : (
                  <Text style={styles.feltTrumpText} numberOfLines={1}>
                    <Text
                      style={[
                        styles.feltTrumpGlyph,
                        {
                          color: isRedSuit(displayedTrumpSuit)
                            ? '#FF6B73'
                            : '#FFFFFF',
                        },
                      ]}
                    >
                      {SUIT_GLYPH[displayedTrumpSuit]}{' '}
                    </Text>
                    {t.suitNames[displayedTrumpSuit].replace(/\s*[♣♠♥♦]/, '')}
                  </Text>
                )}
              </View>
              {state.pendingEggsBonus > 0 && (
                <View style={styles.feltEggsChip}>
                  <Text style={styles.feltEggsText}>
                    🥚 +{state.pendingEggsBonus}
                  </Text>
                </View>
              )}
              {state.orderedFourQueensTeam !== null && (
                <View style={styles.feltOrderChip}>
                  <Text style={styles.feltOrderText}>
                    {t.fourQueensActiveBadge}
                  </Text>
                </View>
              )}
            </View>

            {/* North Seat (Partner) */}
            <View style={styles.northRow}>{renderOpponentBadge(2, 'center')}</View>

            {/* Middle Section: West + Center Arena + East */}
            <View style={styles.middleRow}>
              <View style={styles.sideSeat}>{renderOpponentBadge(1, 'left')}</View>
              <View style={styles.centerSlot}>{renderCenterArena()}</View>
              <View style={styles.sideSeat}>{renderOpponentBadge(3, 'right')}</View>
            </View>

            {/* Status Banner */}
            <View
              style={[
                styles.bannerWrap,
                isCompactLandscape && styles.bannerWrapSlim,
              ]}
            >
              <View
                style={[
                  styles.statusPill,
                  isCompactLandscape && styles.statusPillSlim,
                  statusHighlight && styles.statusPillHighlight,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    {
                      fontSize: Math.round(
                        (isCompactLandscape ? 11.5 : 13) * layout.scale
                      ),
                    },
                    statusHighlight && styles.statusTextHighlight,
                  ]}
                >
                  {statusBanner}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* South Seat: Player's Interactive Fanned Hand */}
        <View
          style={[
            styles.handDock,
            isCompactLandscape && styles.handDockSlim,
            { maxWidth: layout.tableMaxWidth },
          ]}
        >
          <View style={styles.handRow}>
            {state.hands[0].map((card, index) => {
              const playable = playableIds.has(card.id);
              const dimmed = (isHumanTurn || isPickingSwapReturn) && !playable;
              const total = state.hands[0].length;
              const centerOffset = index - (total - 1) / 2;
              const tiltDeg = isCompactLandscape
                ? centerOffset * 1.1
                : layout.isTablet
                  ? centerOffset * 1.4
                  : centerOffset * 1.8;
              const arcY =
                Math.abs(centerOffset) *
                (isCompactLandscape ? 1.1 : layout.isTablet ? 2.2 : 1.8);

              return (
                <View
                  key={card.id}
                  style={[
                    {
                      marginLeft: index === 0 ? 0 : layout.handOverlap,
                      zIndex: playable ? 50 + index : index + 1,
                      elevation: playable ? 8 : 1,
                      transform: [{ rotate: `${tiltDeg}deg` }, { translateY: arcY }],
                    },
                  ]}
                >
                  <PlayingCard
                    card={card}
                    trumpSuit={state.trumpSuit}
                    topTrumpMode={state.roundTopTrumpMode}
                    language={state.settings.language}
                    faceStyle={faceStyle}
                    width={layout.handCardWidth}
                    height={layout.handCardHeight}
                    playable={playable}
                    dimmed={dimmed}
                    showPointHint
                    hideTrumpBadges={hideHandTrumpBadges}
                    onPress={() => handlePlayHumanCard(card.id)}
                  />
                </View>
              );
            })}
          </View>
        </View>

        {/* Full-screen tap-anywhere catcher while showing announcements/reveals/swaps/catches */}
        {tapAnywhereAction !== null && (
          <Pressable
            onPress={tapAnywhereAction}
            style={styles.tapAnywhereOverlay}
            accessibilityRole="button"
          />
        )}
      </View>

      {/* Modals */}
      <SettingsModal
        visible={settingsVisible}
        settings={state.settings}
        onUpdate={onUpdateSettings}
        onNewMatch={handleNewSession}
        onClose={() => setSettingsVisible(false)}
      />

      <RoundSummaryModal
        state={state}
        onContinue={handleContinueAfterRound}
        onEndGame={handleOpenEndGame}
      />

      <SessionEndModal
        visible={sessionEndVisible}
        state={state}
        onNewSession={handleNewSession}
        onBackToMenu={() => {
          setSessionEndVisible(false);
          onBackToMenu();
        }}
        onResume={() => setSessionEndVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: PALETTE.feltDeep,
  },
  tableOuter: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tableFelt: {
    flex: 1,
    backgroundColor: PALETTE.feltMid,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: PALETTE.feltRing,
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  feltInnerBorder: {
    position: 'absolute',
    top: 7,
    right: 7,
    bottom: 7,
    left: 7,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.16)',
  },
  northRow: {
    alignItems: 'center',
    zIndex: 2,
  },
  middleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideSeat: {
    minWidth: 68,
    zIndex: 2,
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    zIndex: 4,
  },
  seatContainer: {
    alignItems: 'center',
  },
  playerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  playerPillActive: {
    borderColor: PALETTE.gold,
    backgroundColor: 'rgba(229, 185, 78, 0.2)',
  },
  partnerBorder: {
    borderLeftWidth: 3,
    borderLeftColor: PALETTE.teamABadge,
  },
  opponentBorder: {
    borderLeftWidth: 3,
    borderLeftColor: PALETTE.teamBBadge,
  },
  teamDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  playerName: {
    color: PALETTE.textPrimary,
    fontWeight: '700',
  },
  countChip: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  countText: {
    color: PALETTE.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  miniRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniStack: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  trickArena: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  trickRing: {
    position: 'absolute',
    width: '82%',
    height: '82%',
    borderRadius: 999,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(229, 185, 78, 0.24)',
    backgroundColor: 'rgba(7, 42, 30, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermarkWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermarkGlyph: {
    fontSize: 54,
    lineHeight: 58,
    fontWeight: '900',
  },
  watermarkLabel: {
    color: 'rgba(246, 223, 152, 0.34)',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginTop: -2,
  },
  trickCardWrap: {
    position: 'absolute',
  },
  promptPanel: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: 'rgba(6, 26, 19, 0.94)',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(229, 185, 78, 0.52)',
    padding: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.42,
    shadowRadius: 10,
    elevation: 10,
  },
  promptTitle: {
    color: PALETTE.goldSoft,
    fontSize: 14.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  promptDesc: {
    color: PALETTE.textSecondary,
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 10,
    lineHeight: 16,
  },
  suitGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    justifyContent: 'center',
  },
  suitBtn: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.35)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  suitBtnGlyph: {
    fontSize: 18,
    fontWeight: '800',
  },
  suitBtnLabel: {
    color: PALETTE.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  styleButtons: {
    width: '100%',
    gap: 7,
  },
  styleChoiceBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.35)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  styleChoiceTitle: {
    color: PALETTE.goldSoft,
    fontSize: 12.5,
    fontWeight: '800',
  },
  styleChoiceDesc: {
    color: PALETTE.textSecondary,
    fontSize: 11,
    marginTop: 2,
    lineHeight: 14,
  },
  revealCardsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
  },
  revealCardColumn: {
    alignItems: 'center',
    gap: 4,
  },
  revealCardIndex: {
    color: PALETTE.textMuted,
    fontSize: 10,
    fontWeight: '800',
  },
  revealCardTag: {
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    maxWidth: 88,
  },
  revealCardTagHigh: {
    color: '#F6B87A',
  },
  revealCardTagSuccess: {
    color: PALETTE.goldSoft,
  },
  dominantCallout: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(229, 185, 78, 0.18)',
    borderWidth: 1,
    borderColor: PALETTE.gold,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dominantCalloutGlyph: {
    fontSize: 18,
    fontWeight: '900',
  },
  dominantCalloutText: {
    color: PALETTE.goldSoft,
    fontSize: 13.5,
    fontWeight: '800',
  },
  redealCallout: {
    marginTop: 10,
    backgroundColor: 'rgba(224, 72, 72, 0.2)',
    borderWidth: 1,
    borderColor: PALETTE.danger,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  redealCalloutText: {
    color: '#FFB3B3',
    fontSize: 12.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  revealActionPill: {
    marginTop: 10,
    backgroundColor: PALETTE.gold,
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 8,
  },
  revealActionText: {
    color: '#1A1204',
    fontSize: 13,
    fontWeight: '800',
  },
  swapBtnRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  swapPrimaryBtn: {
    flex: 1,
    backgroundColor: PALETTE.gold,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  swapPrimaryBtnText: {
    color: '#1A1204',
    fontSize: 12.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  swapSecondaryBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  swapSecondaryBtnText: {
    color: PALETTE.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  bannerWrap: {
    alignItems: 'center',
    marginTop: 2,
    zIndex: 3,
  },
  statusPill: {
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  statusPillHighlight: {
    backgroundColor: 'rgba(229, 185, 78, 0.22)',
    borderColor: PALETTE.gold,
  },
  statusText: {
    color: PALETTE.textSecondary,
    fontWeight: '700',
  },
  statusTextHighlight: {
    color: PALETTE.goldSoft,
  },
  handDock: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
    minHeight: 118,
  },
  handRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  hudBarWrap: {
    zIndex: 20,
  },
  playArea: {
    flex: 1,
    position: 'relative',
  },
  tapAnywhereOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 15,
  },
  announcedSuitBox: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(229, 185, 78, 0.16)',
    borderWidth: 1.5,
    borderColor: PALETTE.gold,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  announcedSuitGlyph: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '900',
  },
  announcedSuitName: {
    color: PALETTE.goldSoft,
    fontSize: 20,
    fontWeight: '900',
  },
  fourCardsWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatContainerInline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerPillSlim: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  tableOuterSlim: {
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  tableFeltSlim: {
    borderRadius: 18,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  feltTopBadges: {
    position: 'absolute',
    top: 10,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 5,
  },
  feltTrumpChip: {
    backgroundColor: 'rgba(5, 22, 16, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.45)',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  feltTrumpChipActive: {
    backgroundColor: 'rgba(5, 22, 16, 0.82)',
    borderColor: PALETTE.gold,
  },
  feltTrumpText: {
    color: PALETTE.goldSoft,
    fontSize: 12,
    fontWeight: '800',
  },
  feltTrumpGlyph: {
    fontSize: 14,
    fontWeight: '900',
  },
  feltEggsChip: {
    backgroundColor: 'rgba(217, 107, 67, 0.32)',
    borderWidth: 1,
    borderColor: PALETTE.teamBBadge,
    borderRadius: 9,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  feltEggsText: {
    color: '#FFD2BF',
    fontSize: 11,
    fontWeight: '800',
  },
  bannerWrapSlim: {
    marginTop: 0,
  },
  statusPillSlim: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 10,
  },
  handDockSlim: {
    paddingTop: 2,
    paddingBottom: 4,
    minHeight: 0,
  },
  watermarkGlyphSlim: {
    fontSize: 38,
    lineHeight: 42,
  },
  b3CardContainer: {
    alignItems: 'center',
  },
  b3OrderBadge: {
    marginBottom: -8,
    zIndex: 4,
    backgroundColor: 'rgba(8, 30, 22, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  b3OrderBadgeFirst: {
    backgroundColor: '#D6B152',
    borderColor: '#FFF0B8',
  },
  b3OrderBadgeWinner: {
    backgroundColor: PALETTE.gold,
    borderColor: '#FFFFFF',
    borderWidth: 1.5,
  },
  b3OrderText: {
    color: PALETTE.textPrimary,
    fontSize: 10,
    fontWeight: '900',
  },
  b3OrderTextDark: {
    color: '#191204',
  },
  fourQueensRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 10,
  },
  feltOrderChip: {
    backgroundColor: 'rgba(229, 185, 78, 0.25)',
    borderWidth: 1,
    borderColor: PALETTE.gold,
    borderRadius: 9,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  feltOrderText: {
    color: PALETTE.goldSoft,
    fontSize: 11,
    fontWeight: '800',
  },
});
