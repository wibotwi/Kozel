import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { GameState } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';

interface SessionEndModalProps {
  visible: boolean;
  state: GameState;
  onNewSession: () => void;
  onResume: () => void;
}

export const SessionEndModal: React.FC<SessionEndModalProps> = ({
  visible,
  state,
  onNewSession,
  onResume,
}) => {
  if (!visible) return null;

  const t = TRANSLATIONS[state.settings.language];
  const aWins = state.teamAGamesWon;
  const bWins = state.teamBGamesWon;
  const scoringMode = state.settings.scoringMode;
  const limit = state.settings.matchScoreLimit;

  let outcome: 'win' | 'lose' | 'tie' = 'tie';
  if (aWins > bWins) {
    outcome = 'win';
  } else if (bWins > aWins) {
    outcome = 'lose';
  } else if (state.teamAScore !== state.teamBScore) {
    // Tie-break by current game progress if 0:0 or equal wins
    const aAhead =
      scoringMode === 'win'
        ? state.teamAScore > state.teamBScore
        : state.teamAScore < state.teamBScore;
    outcome = aAhead ? 'win' : 'lose';
  }

  const title =
    outcome === 'win'
      ? t.sessionEndWinTitle
      : outcome === 'lose'
        ? t.sessionEndLoseTitle
        : t.sessionEndTieTitle;

  const subtitle =
    outcome === 'win'
      ? t.sessionEndWinSubtitle
      : outcome === 'lose'
        ? t.sessionEndLoseSubtitle
        : t.sessionEndTieSubtitle;

  const emblem = outcome === 'win' ? '🏆' : outcome === 'tie' ? '🤝' : '🐐';

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onResume}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.emblem}>{emblem}</Text>
          <Text
            style={[
              styles.title,
              outcome === 'lose' && { color: '#FF9A9A' },
            ]}
          >
            {title}
          </Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          {/* Final Games Won Scoreboard */}
          <Text style={styles.sectionLabel}>{t.sessionGamesWonHeader}</Text>
          <View style={styles.bigScoreBox}>
            <View style={styles.teamCol}>
              <Text style={styles.teamName}>{t.teamYou}</Text>
              <Text style={[styles.bigNumber, { color: PALETTE.goldSoft }]}>
                {aWins}
              </Text>
            </View>
            <Text style={styles.colon}>:</Text>
            <View style={styles.teamCol}>
              <Text style={styles.teamName}>{t.teamOpponents}</Text>
              <Text style={styles.bigNumber}>{bWins}</Text>
            </View>
          </View>

          {/* Current Game Progress & Rounds Played */}
          <View style={styles.metaBox}>
            <Text style={styles.metaText}>
              {t.sessionCurrentGameHeader} ({t.scoreLabel[scoringMode]}):{' '}
              {state.teamAScore}/{limit} — {state.teamBScore}/{limit}
            </Text>
            <Text style={styles.metaSub}>
              {t.sessionRoundsPlayed(state.totalRoundsPlayed)}
            </Text>
          </View>

          <View style={styles.actions}>
            <Pressable onPress={onResume} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>{t.sessionResumeBtn}</Text>
            </Pressable>
            <Pressable onPress={onNewSession} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>{t.sessionNewBtn}</Text>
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
    backgroundColor: 'rgba(2, 12, 8, 0.84)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: PALETTE.surfacePanel,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(229, 185, 78, 0.45)',
    padding: 22,
    alignItems: 'center',
  },
  emblem: {
    fontSize: 48,
    marginBottom: 6,
  },
  title: {
    color: PALETTE.goldSoft,
    fontSize: 23,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    color: PALETTE.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  sectionLabel: {
    color: PALETTE.gold,
    fontSize: 11.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginTop: 18,
    marginBottom: 8,
  },
  bigScoreBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  teamCol: {
    flex: 1,
    alignItems: 'center',
  },
  teamName: {
    color: PALETTE.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  bigNumber: {
    color: PALETTE.textPrimary,
    fontSize: 38,
    fontWeight: '900',
    marginTop: 2,
  },
  colon: {
    color: PALETTE.textMuted,
    fontSize: 28,
    fontWeight: '800',
    marginHorizontal: 8,
  },
  metaBox: {
    marginTop: 14,
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    color: PALETTE.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  metaSub: {
    color: PALETTE.textMuted,
    fontSize: 12,
  },
  actions: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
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
    fontSize: 13.5,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1.3,
    backgroundColor: PALETTE.gold,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#191204',
    fontSize: 14,
    fontWeight: '800',
  },
});
