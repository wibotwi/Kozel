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
import { RulesModal } from '../components/RulesModal';
import { ScoreboardBar } from '../components/ScoreboardBar';
import { SettingsModal } from '../components/SettingsModal';
import { chooseAiCard } from '../game/ai';
import {
  collectCompletedTrick,
  createNewMatch,
  playCard,
  startNextRound,
  updateSettings,
} from '../game/engine';
import { getLegalMoves } from '../game/rules';
import { AiSpeed, GameSettings, GameState, Seat, TrickPlay } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE, useTableLayout } from '../theme/layout';

const BOT_DELAY_MS: Record<AiSpeed, number> = {
  fast: 360,
  normal: 700,
  relaxed: 1100,
};

const TRICK_SWEEP_MS: Record<AiSpeed, number> = {
  fast: 950,
  normal: 1500,
  relaxed: 2150,
};

function triggerLightHaptic(): void {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

export const GameTableScreen: React.FC = () => {
  const [state, setState] = useState<GameState>(() => createNewMatch());
  const [rulesVisible, setRulesVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);

  const layout = useTableLayout();
  const t = TRANSLATIONS[state.settings.language];

  const isHumanTurn = state.phase === 'playing' && state.currentTurn === 0;

  const playableIds = useMemo(() => {
    if (!isHumanTurn) return new Set<string>();
    const legal = getLegalMoves(state.hands[0], state.currentTrick, state.trumpSuit);
    return new Set(legal.map((c) => c.id));
  }, [isHumanTurn, state.hands, state.currentTrick, state.trumpSuit]);

  // Bot turn scheduler
  useEffect(() => {
    if (state.phase !== 'playing' || state.currentTurn === 0) return;

    const timer = setTimeout(() => {
      setState((prev) => {
        if (prev.phase !== 'playing' || prev.currentTurn === 0) return prev;
        const chosen = chooseAiCard(prev, prev.currentTurn);
        return playCard(prev, prev.currentTurn, chosen.id);
      });
    }, BOT_DELAY_MS[state.settings.aiSpeed]);

    return () => clearTimeout(timer);
  }, [state.phase, state.currentTurn, state.currentTrick.length, state.settings.aiSpeed]);

  // Auto-sweep completed tricks after a readable pause
  useEffect(() => {
    if (state.phase !== 'trickComplete') return;

    const timer = setTimeout(() => {
      setState((prev) => collectCompletedTrick(prev));
    }, TRICK_SWEEP_MS[state.settings.aiSpeed]);

    return () => clearTimeout(timer);
  }, [state.phase, state.lastCompletedTrick, state.settings.aiSpeed]);

  const handlePlayHumanCard = useCallback((cardId: string) => {
    triggerLightHaptic();
    setState((prev) => playCard(prev, 0, cardId));
  }, []);

  const handleSweepNow = useCallback(() => {
    setState((prev) => (prev.phase === 'trickComplete' ? collectCompletedTrick(prev) : prev));
  }, []);

  const handleContinueAfterRound = useCallback(() => {
    triggerLightHaptic();
    setState((prev) => startNextRound(prev));
  }, []);

  const handleToggleLanguage = useCallback(() => {
    setState((prev) =>
      updateSettings(prev, {
        language: prev.settings.language === 'ru' ? 'en' : 'ru',
      })
    );
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setState((prev) => updateSettings(prev, patch));
  }, []);

  const handleNewMatch = useCallback(() => {
    setState((prev) => createNewMatch(prev.settings));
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
  if (state.phase === 'trickComplete' && state.lastCompletedTrick) {
    const trick = state.lastCompletedTrick;
    const winnerName = t.seatNames[trick.winnerSeat];
    if (state.settings.catchQueenOfClubsRule && trick.caughtQueenOfClubs) {
      statusBanner = t.queenCaughtBanner(winnerName);
      statusHighlight = true;
    } else {
      statusBanner = t.trickWonBy(winnerName, trick.points);
      statusHighlight = trick.winnerTeam === 'A';
    }
  } else if (state.phase === 'playing' && state.currentTurn !== 0) {
    statusBanner = t.waitingFor(t.seatNames[state.currentTurn]);
    statusHighlight = false;
  }

  const renderOpponentBadge = (seat: Seat, align: 'center' | 'left' | 'right') => {
    const isActive = state.phase === 'playing' && state.currentTurn === seat;
    const isPartner = seat === 2;
    const count = state.hands[seat].length;
    const miniCount = Math.min(count, layout.isTablet ? 8 : 6);
    const horizontalCards = seat === 2;

    return (
      <View
        style={[
          styles.seatContainer,
          align === 'left' && { alignItems: 'flex-start' },
          align === 'right' && { alignItems: 'flex-end' },
        ]}
      >
        <View
          style={[
            styles.playerPill,
            isActive && styles.playerPillActive,
            isPartner ? styles.partnerBorder : styles.opponentBorder,
          ]}
        >
          <View
            style={[
              styles.teamDot,
              { backgroundColor: isPartner ? PALETTE.teamABadge : PALETTE.teamBBadge },
            ]}
          />
          <Text style={[styles.playerName, { fontSize: Math.round(12 * layout.scale) }]}>
            {t.seatNames[seat]}
          </Text>
          <View style={styles.countChip}>
            <Text style={styles.countText}>{t.cardsLeft(count)}</Text>
          </View>
        </View>

        {miniCount > 0 && (
          <View
            style={[
              horizontalCards ? styles.miniRow : styles.miniStack,
              { marginTop: horizontalCards ? 5 : 6 },
            ]}
          >
            {Array.from({ length: miniCount }).map((_, idx) => (
              <CardBack
                key={idx}
                width={layout.miniCardWidth}
                height={layout.miniCardHeight}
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
          language={state.settings.language}
          width={layout.trickCardWidth}
          height={layout.trickCardHeight}
          highlighted={isWinner}
        />
      </View>
    );
  };

  const trickBoxWidth = Math.round(layout.trickCardWidth * 2.55);
  const trickBoxHeight = Math.round(layout.trickCardHeight * 1.95);
  const offsetX = Math.round(layout.trickCardWidth * 0.68);
  const offsetY = Math.round(layout.trickCardHeight * 0.36);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      {/* Top Scoreboard HUD */}
      <ScoreboardBar
        state={state}
        layout={layout}
        onToggleLanguage={handleToggleLanguage}
        onOpenRules={() => setRulesVisible(true)}
        onOpenSettings={() => setSettingsVisible(true)}
      />

      {/* Felt Table Surface */}
      <View style={[styles.tableOuter, { maxWidth: layout.tableMaxWidth }]}>
        <View style={styles.tableFelt}>
          {/* Decorative inner felt ring */}
          <View pointerEvents="none" style={styles.feltInnerBorder} />

          {/* North Seat (Partner) */}
          <View style={styles.northRow}>{renderOpponentBadge(2, 'center')}</View>

          {/* Middle Section: West + Center Trick Arena + East */}
          <View style={styles.middleRow}>
            <View style={styles.sideSeat}>{renderOpponentBadge(1, 'left')}</View>

            <Pressable
              onPress={handleSweepNow}
              style={[
                styles.trickArena,
                {
                  width: trickBoxWidth,
                  height: trickBoxHeight,
                },
              ]}
            >
              <View style={styles.trickRing} />
              {renderTrickSlot(2, { transform: [{ translateY: -offsetY }] })}
              {renderTrickSlot(1, { transform: [{ translateX: -offsetX }] })}
              {renderTrickSlot(3, { transform: [{ translateX: offsetX }] })}
              {renderTrickSlot(0, { transform: [{ translateY: offsetY }] })}
            </Pressable>

            <View style={styles.sideSeat}>{renderOpponentBadge(3, 'right')}</View>
          </View>

          {/* Status Banner */}
          <View style={styles.bannerWrap}>
            <View
              style={[
                styles.statusPill,
                statusHighlight && styles.statusPillHighlight,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { fontSize: Math.round(13 * layout.scale) },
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
      <View style={[styles.handDock, { maxWidth: layout.tableMaxWidth }]}>
        <View style={styles.handRow}>
          {state.hands[0].map((card, index) => {
            const playable = playableIds.has(card.id);
            const dimmed = isHumanTurn && !playable;
            const total = state.hands[0].length;
            const centerOffset = index - (total - 1) / 2;
            const tiltDeg = layout.isTablet ? centerOffset * 1.4 : centerOffset * 1.8;
            const arcY = Math.abs(centerOffset) * (layout.isTablet ? 2.2 : 1.8);

            return (
              <View
                key={card.id}
                style={[
                  {
                    marginLeft: index === 0 ? 0 : layout.handOverlap,
                    zIndex: index + 1,
                    transform: [{ rotate: `${tiltDeg}deg` }, { translateY: arcY }],
                  },
                ]}
              >
                <PlayingCard
                  card={card}
                  trumpSuit={state.trumpSuit}
                  language={state.settings.language}
                  width={layout.handCardWidth}
                  height={layout.handCardHeight}
                  playable={playable}
                  dimmed={dimmed}
                  showPointHint
                  onPress={() => handlePlayHumanCard(card.id)}
                />
              </View>
            );
          })}
        </View>
      </View>

      {/* Modals */}
      <RulesModal
        visible={rulesVisible}
        language={state.settings.language}
        trumpSuit={state.trumpSuit}
        onClose={() => setRulesVisible(false)}
      />

      <SettingsModal
        visible={settingsVisible}
        settings={state.settings}
        onUpdate={handleUpdateSettings}
        onNewMatch={handleNewMatch}
        onClose={() => setSettingsVisible(false)}
      />

      <RoundSummaryModal
        state={state}
        onContinue={handleContinueAfterRound}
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
    minWidth: 74,
    zIndex: 2,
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
  },
  trickCardWrap: {
    position: 'absolute',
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
  },
  handRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
