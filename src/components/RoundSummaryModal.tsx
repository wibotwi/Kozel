import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { GameState, RoundEndReason } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';

interface RoundSummaryModalProps {
  state: GameState;
  onContinue: () => void;
  onEndGame: () => void;
}

export const RoundSummaryModal: React.FC<RoundSummaryModalProps> = ({
  state,
  onContinue,
  onEndGame,
}) => {
  const visible = state.phase === 'roundOver' || state.phase === 'gameOver';
  const summary = state.lastRoundSummary;
  if (!visible || !summary) return null;

  const t = TRANSLATIONS[state.settings.language];
  const limit = state.settings.matchScoreLimit;
  const isGameOver = state.phase === 'gameOver';
  const playerWonGame = summary.gameWinner === 'A';

  const reasonLabels: Record<RoundEndReason, string> = {
    normal: t.reasonNormal,
    under30: t.reasonUnder30,
    shutout: t.reasonShutout,
    dryKozel: t.reasonDryKozel,
    eggs: t.reasonEggs,
    queenCaught: t.reasonQueenCaught(state.roundTopTrumpMode),
  };

  const title = isGameOver
    ? playerWonGame
      ? t.gameOverWinTitle
      : t.gameOverLoseTitle
    : `${t.roundOverTitle} #${summary.roundNumber}`;

  const scoredTeamName =
    summary.scoredTeam === 'A'
      ? t.teamYou
      : summary.scoredTeam === 'B'
        ? t.teamOpponents
        : null;

  const dryWinnerName =
    summary.dryKozelWinner === 'A'
      ? t.teamYou
      : summary.dryKozelWinner === 'B'
        ? t.teamOpponents
        : null;

  const isGoodForPlayer =
    summary.scoringMode === 'win'
      ? summary.scoredTeam === 'A'
      : summary.scoredTeam === 'B';

  const teamAFill = Math.min(100, Math.round((state.teamAScore / limit) * 100));
  const teamBFill = Math.min(100, Math.round((state.teamBScore / limit) * 100));

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text
            style={[
              styles.title,
              isGameOver && {
                color: playerWonGame ? PALETTE.goldSoft : '#FF8A8A',
              },
            ]}
          >
            {title}
          </Text>

          {isGameOver && (
            <Text style={styles.matchDesc}>
              {playerWonGame
                ? t.gameOverWinDesc(summary.scoringMode)
                : t.gameOverLoseDesc(summary.scoringMode)}
            </Text>
          )}

          <View style={styles.reasonPill}>
            <Text style={styles.reasonText}>{reasonLabels[summary.reason]}</Text>
          </View>

          {/* Points & Tricks Comparison */}
          <View style={styles.scoreRow}>
            <View style={styles.scoreCol}>
              <Text style={styles.colTeam}>{t.teamYou}</Text>
              <Text style={styles.colBig}>{summary.teamAPoints}</Text>
              <Text style={styles.colSub}>
                {t.tricks}: {summary.teamATricks}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.scoreCol}>
              <Text style={styles.colTeam}>{t.teamOpponents}</Text>
              <Text style={styles.colBig}>{summary.teamBPoints}</Text>
              <Text style={styles.colSub}>
                {t.tricks}: {summary.teamBTricks}
              </Text>
            </View>
          </View>

          {/* Dry Kozel special award */}
          {dryWinnerName && (
            <View
              style={[
                styles.awardBox,
                summary.dryKozelWinner === 'A'
                  ? styles.awardBoxGood
                  : styles.awardBoxBad,
              ]}
            >
              <Text style={styles.awardText}>
                {t.dryKozelAwardText(dryWinnerName)}
              </Text>
            </View>
          )}

          {/* Regular Score Award */}
          {scoredTeamName && summary.scoreAwarded > 0 && (
            <View
              style={[
                styles.awardBox,
                isGoodForPlayer ? styles.awardBoxGood : styles.awardBoxBad,
              ]}
            >
              <Text style={styles.awardText}>
                {t.scoreAdded(
                  scoredTeamName,
                  summary.scoreAwarded,
                  summary.scoringMode
                )}
              </Text>
            </View>
          )}

          {summary.eggsCarriedNext > 0 && (
            <View style={styles.eggsNotice}>
              <Text style={styles.eggsNoticeText}>
                {t.eggsCarriedText(summary.eggsCarriedNext)}
              </Text>
            </View>
          )}

          {/* Session Games Won Strip */}
          <View style={styles.winsBanner}>
            <Text style={styles.winsBannerText}>
              🏆 {t.gamesWonLabel}: {t.teamYou} {state.teamAGamesWon} :{' '}
              {state.teamBGamesWon} {t.teamOpponents}
            </Text>
          </View>

          {/* Current Game Progress Bars (0..12) */}
          <View style={styles.barsSection}>
            <View style={styles.barGroup}>
              <View style={styles.barHeader}>
                <Text style={styles.barLabel}>
                  {t.teamYou} ({t.scoreLabel[summary.scoringMode]})
                </Text>
                <Text style={styles.barValue}>
                  {state.teamAScore} / {limit}
                </Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${teamAFill}%`, backgroundColor: PALETTE.teamABadge },
                  ]}
                />
              </View>
            </View>

            <View style={styles.barGroup}>
              <View style={styles.barHeader}>
                <Text style={styles.barLabel}>
                  {t.teamOpponents} ({t.scoreLabel[summary.scoringMode]})
                </Text>
                <Text style={styles.barValue}>
                  {state.teamBScore} / {limit}
                </Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${teamBFill}%`, backgroundColor: PALETTE.teamBBadge },
                  ]}
                />
              </View>
            </View>
          </View>

          {/* Ask Continue Game OR End Game after every round */}
          <View style={styles.actionsRow}>
            <Pressable onPress={onEndGame} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>{t.endThisGameBtn}</Text>
            </Pressable>
            <Pressable onPress={onContinue} style={styles.ctaBtn}>
              <Text style={styles.ctaText}>
                {isGameOver ? t.nextGameBtn : t.continueGameBtn}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 12, 8, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 430,
    backgroundColor: PALETTE.surfacePanel,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.3)',
    padding: 20,
    alignItems: 'center',
  },
  title: {
    color: PALETTE.goldSoft,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  matchDesc: {
    color: PALETTE.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  reasonPill: {
    marginTop: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  reasonText: {
    color: PALETTE.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  scoreRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 14,
    paddingVertical: 12,
  },
  scoreCol: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 44,
    backgroundColor: PALETTE.surfaceBorder,
  },
  colTeam: {
    color: PALETTE.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  colBig: {
    color: PALETTE.textPrimary,
    fontSize: 28,
    fontWeight: '900',
    marginVertical: 2,
  },
  colSub: {
    color: PALETTE.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  awardBox: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  awardBoxGood: {
    backgroundColor: 'rgba(34, 168, 107, 0.16)',
    borderColor: PALETTE.teamABadge,
  },
  awardBoxBad: {
    backgroundColor: 'rgba(224, 72, 72, 0.16)',
    borderColor: PALETTE.danger,
  },
  awardText: {
    color: PALETTE.textPrimary,
    fontSize: 13.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  eggsNotice: {
    marginTop: 8,
    backgroundColor: PALETTE.goldDim,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  eggsNoticeText: {
    color: PALETTE.goldSoft,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  winsBanner: {
    marginTop: 12,
    backgroundColor: 'rgba(229, 185, 78, 0.14)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.35)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    width: '100%',
    alignItems: 'center',
  },
  winsBannerText: {
    color: PALETTE.goldSoft,
    fontSize: 12.5,
    fontWeight: '800',
  },
  barsSection: {
    width: '100%',
    gap: 9,
    marginTop: 12,
  },
  barGroup: {
    gap: 4,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  barLabel: {
    color: PALETTE.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  barValue: {
    color: PALETTE.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  barTrack: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  actionsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  secondaryBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
  },
  secondaryBtnText: {
    color: PALETTE.textPrimary,
    fontSize: 14.5,
    fontWeight: '700',
  },
  ctaBtn: {
    flex: 1.3,
    backgroundColor: PALETTE.gold,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  ctaText: {
    color: '#191204',
    fontSize: 15,
    fontWeight: '800',
  },
});
