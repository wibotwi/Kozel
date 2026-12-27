import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTeamForSeat } from '../game/rules';
import { getTeamDisplay } from '../game/teamDisplay';
import { GameState, Language } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE, TableLayout } from '../theme/layout';

interface ScoreboardBarProps {
  state: GameState;
  layout: TableLayout;
  onBackToMenu: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onEndGame: () => void;
}

export const ScoreboardBar: React.FC<ScoreboardBarProps> = ({
  state,
  layout,
  onBackToMenu,
  onOpenRules,
  onOpenSettings,
  onEndGame,
}) => {
  const lang: Language = state.settings.language;
  const t = TRANSLATIONS[lang];
  const teams = getTeamDisplay(state.settings.playerTeamColor, lang);
  const limit = state.settings.matchScoreLimit;
  const compact = layout.isCompactPhone && !layout.isLandscape;
  const trumpOwnerTeam = getTeamForSeat(state.trumpChooserSeat);
  const showPrelim = state.settings.showPreliminaryRoundPoints;

  const trumpPending =
    state.phase === 'chooseFirstTrump' ||
    state.phase === 'chooseRevealStyle' ||
    (state.phase === 'revealingTrump' && !state.trumpReveal?.decidedTrump);

  const displayedTrumpSuit =
    state.phase === 'revealingTrump' && state.trumpReveal?.decidedTrump
      ? state.trumpReveal.decidedTrump
      : state.trumpSuit;

  return (
    <View style={[styles.container, { maxWidth: layout.tableMaxWidth }]}>
      {/* Left: Menu button + Team A (Player's chosen Red or Black team) */}
      <View style={styles.leftCluster}>
        <Pressable
          onPress={onBackToMenu}
          style={styles.menuBtn}
          hitSlop={6}
          accessibilityLabel={t.backToMenuBtn}
        >
          <Text style={styles.menuBtnText}>☰</Text>
        </Pressable>
        <View
          style={[
            styles.teamBox,
            { borderLeftWidth: 3, borderLeftColor: teams.teamAColor },
            trumpOwnerTeam === 'A' && styles.trumpOwnerBox,
          ]}
        >
          <View style={styles.teamHeader}>
            <View style={[styles.dot, { backgroundColor: teams.teamAColor }]} />
            {trumpOwnerTeam === 'A' && <Text style={styles.trumpStar}>★</Text>}
            <Text
              style={[styles.teamLabel, compact && styles.teamLabelCompact]}
              numberOfLines={1}
            >
              {teams.teamAName}
            </Text>
            <View style={styles.winsPill}>
              <Text style={styles.winsText}>🏆{state.teamAGamesWon}</Text>
            </View>
          </View>
          <View style={styles.metricsRow}>
            <Text style={styles.penaltyScore}>
              {state.teamAScore}
              <Text style={styles.penaltyLimit}>/{limit}</Text>
            </Text>
            {showPrelim && (
              <View style={styles.pillPoints}>
                <Text style={styles.pillPointsText}>{state.teamARoundPoints}</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Center: Round, Top Trump Badge, Dominant Suit Pill, Eggs */}
      <View style={styles.centerBox}>
        <Text style={styles.roundText}>
          {t.round} {state.roundNumber} · {t.topTrumpBadge[state.roundTopTrumpMode]}
        </Text>
        <View style={styles.badgesRow}>
          <View
            style={[
              styles.trumpChip,
              !trumpPending && styles.trumpChipActive,
            ]}
          >
            {trumpPending ? (
              <Text style={styles.trumpChipText}>{t.trump}: ?</Text>
            ) : (
              <Text style={styles.trumpChipText}>
                <Text
                  style={[
                    styles.trumpGlyphInline,
                    {
                      color:
                        displayedTrumpSuit === 'hearts' ||
                        displayedTrumpSuit === 'diamonds'
                          ? '#FF6B73'
                          : '#FFFFFF',
                    },
                  ]}
                >
                  {displayedTrumpSuit === 'clubs'
                    ? '♣'
                    : displayedTrumpSuit === 'spades'
                      ? '♠'
                      : displayedTrumpSuit === 'hearts'
                        ? '♥'
                        : '♦'}{' '}
                </Text>
                {t.suitNames[displayedTrumpSuit].replace(/\s*[♣♠♥♦]/, '')}
              </Text>
            )}
          </View>
          {state.pendingEggsBonus > 0 && (
            <View style={styles.eggsChip}>
              <Text style={styles.eggsChipText}>
                {t.eggsBadge} +{state.pendingEggsBonus}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Right: Team B + Action Icons */}
      <View style={styles.rightCluster}>
        <View
          style={[
            styles.teamBox,
            { borderLeftWidth: 3, borderLeftColor: teams.teamBColor },
            trumpOwnerTeam === 'B' && styles.trumpOwnerBox,
          ]}
        >
          <View style={styles.teamHeader}>
            <View style={[styles.dot, { backgroundColor: teams.teamBColor }]} />
            {trumpOwnerTeam === 'B' && <Text style={styles.trumpStar}>★</Text>}
            <Text
              style={[styles.teamLabel, compact && styles.teamLabelCompact]}
              numberOfLines={1}
            >
              {teams.teamBName}
            </Text>
            <View style={styles.winsPill}>
              <Text style={styles.winsText}>🏆{state.teamBGamesWon}</Text>
            </View>
          </View>
          <View style={styles.metricsRow}>
            <Text style={styles.penaltyScore}>
              {state.teamBScore}
              <Text style={styles.penaltyLimit}>/{limit}</Text>
            </Text>
            {showPrelim && (
              <View style={styles.pillPoints}>
                <Text style={styles.pillPointsText}>{state.teamBRoundPoints}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.actionsColumn}>
          <Pressable
            onPress={onEndGame}
            style={[styles.iconBtn, styles.endBtn]}
            hitSlop={6}
          >
            <Text style={styles.endBtnText}>{t.endGameBtn}</Text>
          </Pressable>
          <View style={styles.actionsRow}>
            <Pressable onPress={onOpenRules} style={styles.iconBtn} hitSlop={6}>
              <Text style={styles.iconBtnText}>?</Text>
            </Pressable>
            <Pressable onPress={onOpenSettings} style={styles.iconBtn} hitSlop={6}>
              <Text style={styles.iconBtnText}>⚙</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 5,
  },
  leftCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  menuBtn: {
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 10,
    width: 30,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBtnText: {
    color: PALETTE.goldSoft,
    fontSize: 15,
    fontWeight: '800',
  },
  teamBox: {
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 5,
    minWidth: 92,
  },
  trumpOwnerBox: {
    borderColor: 'rgba(229, 185, 78, 0.55)',
  },
  trumpStar: {
    color: PALETTE.gold,
    fontSize: 12,
    fontWeight: '900',
  },
  teamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  teamLabel: {
    color: PALETTE.textSecondary,
    fontSize: 10.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  teamLabelCompact: {
    fontSize: 9.5,
  },
  winsPill: {
    marginLeft: 'auto',
    backgroundColor: 'rgba(229, 185, 78, 0.18)',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  winsText: {
    color: PALETTE.goldSoft,
    fontSize: 10,
    fontWeight: '800',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 2,
    gap: 8,
  },
  penaltyScore: {
    color: PALETTE.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  penaltyLimit: {
    color: PALETTE.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  pillPoints: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  pillPointsText: {
    color: PALETTE.goldSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 76,
  },
  roundText: {
    color: PALETTE.textPrimary,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  trumpChip: {
    backgroundColor: PALETTE.goldDim,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.45)',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  trumpChipActive: {
    backgroundColor: 'rgba(229, 185, 78, 0.28)',
    borderWidth: 1.5,
    borderColor: PALETTE.gold,
  },
  trumpChipText: {
    color: PALETTE.goldSoft,
    fontSize: 12,
    fontWeight: '800',
  },
  trumpGlyphInline: {
    fontSize: 14,
    fontWeight: '900',
  },
  eggsChip: {
    backgroundColor: 'rgba(217, 107, 67, 0.25)',
    borderWidth: 1,
    borderColor: PALETTE.teamBBadge,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  eggsChipText: {
    color: '#FFD2BF',
    fontSize: 10,
    fontWeight: '800',
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionsColumn: {
    gap: 4,
    alignItems: 'flex-end',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  iconBtn: {
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 8,
    minWidth: 28,
    height: 24,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: {
    color: PALETTE.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  endBtn: {
    borderColor: 'rgba(229, 185, 78, 0.5)',
    backgroundColor: 'rgba(229, 185, 78, 0.16)',
    paddingHorizontal: 8,
  },
  endBtnText: {
    color: PALETTE.goldSoft,
    fontSize: 10.5,
    fontWeight: '800',
  },
});
