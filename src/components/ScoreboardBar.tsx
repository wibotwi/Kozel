import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getTeamForSeat } from '../game/rules';
import { getTeamDisplay } from '../game/teamDisplay';
import { GameState, Language, Suit } from '../game/types';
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

const SUIT_TEXT_GLYPH: Record<Suit, string> = {
  clubs: '♣\uFE0E',
  spades: '♠\uFE0E',
  hearts: '♥\uFE0E',
  diamonds: '♦\uFE0E',
};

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
  const useTwoRows = !layout.isTablet && !layout.isLandscape;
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

  const topTrumpShort = state.roundTopTrumpMode === 'six' ? '6★' : '7★';

  const renderTrumpChip = () => (
    <View style={[styles.trumpChip, !trumpPending && styles.trumpChipActive]}>
      {trumpPending ? (
        <Text style={styles.trumpChipText} numberOfLines={1}>
          {t.trump}: ?
        </Text>
      ) : (
        <Text style={styles.trumpChipText} numberOfLines={1}>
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
            {SUIT_TEXT_GLYPH[displayedTrumpSuit]}{' '}
          </Text>
          {t.suitNames[displayedTrumpSuit].replace(/\s*[♣♠♥♦]/, '')}
        </Text>
      )}
    </View>
  );

  const renderTeamCard = (
    team: 'A' | 'B',
    name: string,
    color: string,
    score: number,
    gamesWon: number,
    roundPoints: number,
    flexStretch: boolean
  ) => (
    <View
      style={[
        styles.teamBox,
        flexStretch && styles.teamBoxFlex,
        { borderLeftWidth: 3, borderLeftColor: color },
        trumpOwnerTeam === team && styles.trumpOwnerBox,
      ]}
    >
      <View style={styles.teamHeader}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        {trumpOwnerTeam === team && <Text style={styles.trumpStar}>★</Text>}
        <Text style={styles.teamLabel} numberOfLines={1}>
          {name}
        </Text>
        <View style={styles.winsPill}>
          <Text style={styles.winsText}>🏆{gamesWon}</Text>
        </View>
      </View>
      <View style={styles.metricsRow}>
        <Text style={styles.penaltyScore}>
          {score}
          <Text style={styles.penaltyLimit}>/{limit}</Text>
        </Text>
        {showPrelim && (
          <View style={styles.pillPoints}>
            <Text style={styles.pillPointsText}>{roundPoints}</Text>
          </View>
        )}
      </View>
    </View>
  );

  if (useTwoRows) {
    return (
      <View style={[styles.stackedContainer, { maxWidth: layout.tableMaxWidth }]}>
        {/* Row 1: Menu | Round + Single-line Trump Chip | End + Rules + Settings */}
        <View style={styles.topUtilityRow}>
          <Pressable
            onPress={onBackToMenu}
            style={styles.menuBtnCompact}
            hitSlop={6}
            accessibilityLabel={t.backToMenuBtn}
          >
            <Text style={styles.menuBtnText}>☰</Text>
          </Pressable>

          <View style={styles.topCenterCluster}>
            <Text style={styles.roundText} numberOfLines={1}>
              {t.round} {state.roundNumber} ·{' '}
              <Text style={styles.clubGlyph}>♣{'\uFE0E'}</Text>
              {topTrumpShort}
            </Text>
            {renderTrumpChip()}
            {state.pendingEggsBonus > 0 && (
              <View style={styles.eggsChip}>
                <Text style={styles.eggsChipText} numberOfLines={1}>
                  +{state.pendingEggsBonus}🥚
                </Text>
              </View>
            )}
          </View>

          <View style={styles.topRightActions}>
            <Pressable
              onPress={onEndGame}
              style={[styles.iconBtn, styles.endBtn]}
              hitSlop={6}
            >
              <Text style={styles.endBtnText} numberOfLines={1}>
                {t.endGameBtn}
              </Text>
            </Pressable>
            <Pressable onPress={onOpenRules} style={styles.iconBtn} hitSlop={6}>
              <Text style={styles.iconBtnText}>?</Text>
            </Pressable>
            <Pressable
              onPress={onOpenSettings}
              style={styles.iconBtn}
              hitSlop={6}
            >
              <Text style={styles.iconBtnText}>⚙</Text>
            </Pressable>
          </View>
        </View>

        {/* Row 2: Equal 50/50 Team Scorecards */}
        <View style={styles.teamsRow}>
          {renderTeamCard(
            'A',
            teams.teamAName,
            teams.teamAColor,
            state.teamAScore,
            state.teamAGamesWon,
            state.teamARoundPoints,
            true
          )}
          {renderTeamCard(
            'B',
            teams.teamBName,
            teams.teamBColor,
            state.teamBScore,
            state.teamBGamesWon,
            state.teamBRoundPoints,
            true
          )}
        </View>
      </View>
    );
  }

  // Wide screens (tablets & landscape): sleek single-row layout
  return (
    <View style={[styles.container, { maxWidth: layout.tableMaxWidth }]}>
      <View style={styles.leftCluster}>
        <Pressable
          onPress={onBackToMenu}
          style={styles.menuBtn}
          hitSlop={6}
          accessibilityLabel={t.backToMenuBtn}
        >
          <Text style={styles.menuBtnText}>☰</Text>
        </Pressable>
        {renderTeamCard(
          'A',
          teams.teamAName,
          teams.teamAColor,
          state.teamAScore,
          state.teamAGamesWon,
          state.teamARoundPoints,
          false
        )}
      </View>

      <View style={styles.centerBox}>
        <Text style={styles.roundText} numberOfLines={1}>
          {t.round} {state.roundNumber} ·{' '}
          <Text style={styles.clubGlyph}>♣{'\uFE0E'}</Text>
          {topTrumpShort}
        </Text>
        <View style={styles.badgesRow}>
          {renderTrumpChip()}
          {state.pendingEggsBonus > 0 && (
            <View style={styles.eggsChip}>
              <Text style={styles.eggsChipText}>
                {t.eggsBadge} +{state.pendingEggsBonus}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.rightCluster}>
        {renderTeamCard(
          'B',
          teams.teamBName,
          teams.teamBColor,
          state.teamBScore,
          state.teamBGamesWon,
          state.teamBRoundPoints,
          false
        )}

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
            <Pressable
              onPress={onOpenSettings}
              style={styles.iconBtn}
              hitSlop={6}
            >
              <Text style={styles.iconBtnText}>⚙</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  stackedContainer: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 4,
    gap: 5,
  },
  topUtilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  menuBtnCompact: {
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 9,
    width: 30,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenterCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minWidth: 0,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  teamsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  container: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  leftCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  menuBtn: {
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 10,
    width: 32,
    height: 46,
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
    borderRadius: 11,
    paddingHorizontal: 9,
    paddingVertical: 4,
    minWidth: 116,
  },
  teamBoxFlex: {
    flex: 1,
    minWidth: 0,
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
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  teamLabel: {
    color: PALETTE.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  winsPill: {
    marginLeft: 'auto',
    backgroundColor: 'rgba(229, 185, 78, 0.18)',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  winsText: {
    color: PALETTE.goldSoft,
    fontSize: 10.5,
    fontWeight: '800',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 1,
    gap: 8,
  },
  penaltyScore: {
    color: PALETTE.textPrimary,
    fontSize: 16,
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
    fontSize: 11.5,
    fontWeight: '700',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  roundText: {
    color: PALETTE.textPrimary,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  clubGlyph: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
    justifyContent: 'center',
  },
  trumpChip: {
    backgroundColor: PALETTE.goldDim,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.45)',
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  trumpChipActive: {
    backgroundColor: 'rgba(229, 185, 78, 0.24)',
    borderWidth: 1.5,
    borderColor: PALETTE.gold,
  },
  trumpChipText: {
    color: PALETTE.goldSoft,
    fontSize: 11.5,
    fontWeight: '800',
  },
  trumpGlyphInline: {
    fontSize: 13,
    fontWeight: '900',
  },
  eggsChip: {
    backgroundColor: 'rgba(217, 107, 67, 0.25)',
    borderWidth: 1,
    borderColor: PALETTE.teamBBadge,
    borderRadius: 8,
    paddingHorizontal: 5,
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
    height: 28,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: {
    color: PALETTE.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  endBtn: {
    borderColor: 'rgba(229, 185, 78, 0.5)',
    backgroundColor: 'rgba(229, 185, 78, 0.16)',
    paddingHorizontal: 7,
  },
  endBtnText: {
    color: PALETTE.goldSoft,
    fontSize: 10.5,
    fontWeight: '800',
  },
});
