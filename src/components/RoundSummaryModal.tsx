import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { GameState, RoundEndReason } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';

interface RoundSummaryModalProps {
  state: GameState;
  onContinue: () => void;
}

export const RoundSummaryModal: React.FC<RoundSummaryModalProps> = ({
  state,
  onContinue,
}) => {
  const visible = state.phase === 'roundOver' || state.phase === 'matchOver';
  const summary = state.lastRoundSummary;
  if (!visible || !summary) return null;

  const t = TRANSLATIONS[state.settings.language];
  const limit = state.settings.matchPenaltyLimit;
  const isMatchOver = state.phase === 'matchOver';
  const playerWonMatch = summary.matchWinner === 'A';

  const reasonLabels: Record<RoundEndReason, string> = {
    normal: t.reasonNormal,
    under30: t.reasonUnder30,
    shutout: t.reasonShutout,
    eggs: t.reasonEggs,
    queenCaught: t.reasonQueenCaught(state.roundTopTrumpMode),
  };

  const title = isMatchOver
    ? playerWonMatch
      ? t.matchOverWinTitle
      : t.matchOverLoseTitle
    : `${t.roundOverTitle} #${summary.roundNumber}`;

  const loserName =
    summary.loserTeam === 'A'
      ? t.teamYou
      : summary.loserTeam === 'B'
        ? t.teamOpponents
        : null;

  const teamAFill = Math.min(100, Math.round((state.teamAPenalty / limit) * 100));
  const teamBFill = Math.min(100, Math.round((state.teamBPenalty / limit) * 100));

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text
            style={[
              styles.title,
              isMatchOver && {
                color: playerWonMatch ? PALETTE.goldSoft : '#FF8A8A',
              },
            ]}
          >
            {title}
          </Text>

          {isMatchOver && (
            <Text style={styles.matchDesc}>
              {playerWonMatch ? t.matchOverWinDesc : t.matchOverLoseDesc}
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

          {/* Penalty Award */}
          {loserName && summary.penaltyAwarded > 0 && (
            <View
              style={[
                styles.awardBox,
                summary.loserTeam === 'A' ? styles.awardBoxBad : styles.awardBoxGood,
              ]}
            >
              <Text style={styles.awardText}>
                {t.penaltyAdded(loserName, summary.penaltyAwarded)}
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

          {/* Match Penalty Progress Bars */}
          <View style={styles.barsSection}>
            <View style={styles.barGroup}>
              <View style={styles.barHeader}>
                <Text style={styles.barLabel}>{t.teamYou}</Text>
                <Text style={styles.barValue}>
                  {state.teamAPenalty} / {limit}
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
                <Text style={styles.barLabel}>{t.teamOpponents}</Text>
                <Text style={styles.barValue}>
                  {state.teamBPenalty} / {limit}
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

          <Pressable onPress={onContinue} style={styles.ctaBtn}>
            <Text style={styles.ctaText}>
              {isMatchOver ? t.playAgain : t.nextRound}
            </Text>
          </Pressable>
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
    maxWidth: 420,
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
    marginTop: 12,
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
    marginTop: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 14,
    paddingVertical: 14,
  },
  scoreCol: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 46,
    backgroundColor: PALETTE.surfaceBorder,
  },
  colTeam: {
    color: PALETTE.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  colBig: {
    color: PALETTE.textPrimary,
    fontSize: 30,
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
    fontSize: 14,
    fontWeight: '800',
  },
  eggsNotice: {
    marginTop: 10,
    backgroundColor: PALETTE.goldDim,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  eggsNoticeText: {
    color: PALETTE.goldSoft,
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  barsSection: {
    width: '100%',
    gap: 10,
    marginTop: 16,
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
    fontSize: 12,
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
  ctaBtn: {
    width: '100%',
    marginTop: 18,
    backgroundColor: PALETTE.gold,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  ctaText: {
    color: '#191204',
    fontSize: 16,
    fontWeight: '800',
  },
});
