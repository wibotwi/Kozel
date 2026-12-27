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
  onOpenSettings: () => void;
  onEndGame: () => void;
}

export const ScoreboardBar: React.FC<ScoreboardBarProps> = ({
  state,
  layout,
  onBackToMenu,
  onOpenSettings,
  onEndGame,
}) => {
  const lang: Language = state.settings.language;
  const t = TRANSLATIONS[lang];
  const teams = getTeamDisplay(state.settings.playerTeamColor, lang);
  const limit = state.settings.matchScoreLimit;
  const slimLandscape = layout.isLandscape && !layout.isTablet;
  const trumpOwnerTeam = getTeamForSeat(state.trumpChooserSeat);
  const showPrelim = state.settings.showPreliminaryRoundPoints;

  const renderTeamCard = (
    team: 'A' | 'B',
    name: string,
    color: string,
    score: number,
    gamesWon: number,
    roundPoints: number
  ) => {
    if (slimLandscape) {
      // Ultra-slim single-line scorecard in landscape phones so the felt field gets max height
      return (
        <View
          style={[
            styles.teamBoxSlim,
            { borderLeftWidth: 3, borderLeftColor: color },
            trumpOwnerTeam === team && styles.trumpOwnerBox,
          ]}
        >
          <View style={[styles.dot, { backgroundColor: color }]} />
          {trumpOwnerTeam === team && <Text style={styles.trumpStar}>★</Text>}
          <Text style={styles.teamLabelSlim} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.scoreSlim}>
            {score}
            <Text style={styles.penaltyLimit}>/{limit}</Text>
          </Text>
          {showPrelim && (
            <View style={styles.pillPoints}>
              <Text style={styles.pillPointsText}>{roundPoints}</Text>
            </View>
          )}
          <View style={styles.winsPill}>
            <Text style={styles.winsText}>🏆{gamesWon}</Text>
          </View>
        </View>
      );
    }

    return (
      <View
        style={[
          styles.teamBox,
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
  };

  return (
    <View
      style={[
        styles.container,
        slimLandscape && styles.containerSlim,
        { maxWidth: layout.tableMaxWidth },
      ]}
    >
      {/* Left: Menu icon */}
      <Pressable
        onPress={onBackToMenu}
        style={[styles.iconBtn, slimLandscape && styles.iconBtnSlim]}
        hitSlop={6}
        accessibilityLabel={t.backToMenuBtn}
      >
        <Text style={styles.menuBtnText}>☰</Text>
      </Pressable>

      {/* Center: Equal 50/50 Team Scorecards */}
      <View style={styles.teamsCluster}>
        {renderTeamCard(
          'A',
          teams.teamAName,
          teams.teamAColor,
          state.teamAScore,
          state.teamAGamesWon,
          state.teamARoundPoints
        )}
        {renderTeamCard(
          'B',
          teams.teamBName,
          teams.teamBColor,
          state.teamBScore,
          state.teamBGamesWon,
          state.teamBRoundPoints
        )}
      </View>

      {/* Right: Finish flag icon + Settings gear icon */}
      <View style={styles.rightActions}>
        <Pressable
          onPress={onEndGame}
          style={[styles.iconBtn, styles.finishBtn, slimLandscape && styles.iconBtnSlim]}
          hitSlop={6}
          accessibilityLabel={t.endGameBtn}
        >
          <Text style={styles.finishIcon}>🏁</Text>
        </Pressable>
        <Pressable
          onPress={onOpenSettings}
          style={[styles.iconBtn, slimLandscape && styles.iconBtnSlim]}
          hitSlop={6}
          accessibilityLabel={t.settings}
        >
          <Text style={styles.iconBtnText}>⚙</Text>
        </Pressable>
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
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
  },
  containerSlim: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    gap: 6,
  },
  teamsCluster: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    minWidth: 0,
  },
  teamBox: {
    flex: 1,
    minWidth: 0,
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 11,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  teamBoxSlim: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 4,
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
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  teamLabelSlim: {
    color: PALETTE.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
    flexShrink: 1,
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
    marginTop: 1,
    gap: 6,
  },
  penaltyScore: {
    color: PALETTE.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  scoreSlim: {
    color: PALETTE.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    marginLeft: 2,
  },
  penaltyLimit: {
    color: PALETTE.textMuted,
    fontSize: 10.5,
    fontWeight: '600',
  },
  pillPoints: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 7,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  pillPointsText: {
    color: PALETTE.goldSoft,
    fontSize: 11,
    fontWeight: '700',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  iconBtn: {
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 10,
    width: 34,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnSlim: {
    width: 30,
    height: 28,
    borderRadius: 8,
  },
  menuBtnText: {
    color: PALETTE.goldSoft,
    fontSize: 16,
    fontWeight: '800',
  },
  iconBtnText: {
    color: PALETTE.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  finishBtn: {
    borderColor: 'rgba(229, 185, 78, 0.45)',
    backgroundColor: 'rgba(229, 185, 78, 0.14)',
  },
  finishIcon: {
    fontSize: 14,
  },
});
