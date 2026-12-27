import React from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { getTeamDisplay } from '../game/teamDisplay';
import { GameState } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';

const ENDING_ART = {
  tails: require('../../assets/endings/tails.jpg'),
  rottenEggs: require('../../assets/endings/rotten_eggs.jpg'),
  victory: require('../../assets/endings/victory.jpg'),
  kozelLoss: require('../../assets/endings/kozel_loss.jpg'),
};

interface SessionEndModalProps {
  visible: boolean;
  state: GameState;
  onNewSession: () => void;
  onBackToMenu: () => void;
  onResume: () => void;
}

export const SessionEndModal: React.FC<SessionEndModalProps> = ({
  visible,
  state,
  onNewSession,
  onBackToMenu,
  onResume,
}) => {
  if (!visible) return null;

  const lang = state.settings.language;
  const t = TRANSLATIONS[lang];
  const teams = getTeamDisplay(state.settings.playerTeamColor, lang);
  const aWins = state.teamAGamesWon;
  const bWins = state.teamBGamesWon;
  const scoringMode = state.settings.scoringMode;
  const limit = state.settings.matchScoreLimit;
  const lastSummary = state.lastRoundSummary;

  let outcome: 'win' | 'lose' | 'tie' = 'tie';
  if (aWins > bWins) {
    outcome = 'win';
  } else if (bWins > aWins) {
    outcome = 'lose';
  } else if (state.teamAScore !== state.teamBScore) {
    const aAhead =
      scoringMode === 'win'
        ? state.teamAScore > state.teamBScore
        : state.teamAScore < state.teamBScore;
    outcome = aAhead ? 'win' : 'lose';
  }

  const title =
    outcome === 'win'
      ? t.sessionEndWinTitle(teams.teamAName)
      : outcome === 'lose'
        ? t.sessionEndLoseTitle
        : t.sessionEndTieTitle;

  const subtitle =
    outcome === 'win'
      ? t.sessionEndWinSubtitle(teams.teamAName)
      : outcome === 'lose'
        ? t.sessionEndLoseSubtitle(teams.teamBName)
        : t.sessionEndTieSubtitle(teams.teamAName, teams.teamBName);

  let artSource = ENDING_ART.victory;
  if (lastSummary?.rottenEggsTeam && outcome === 'lose') {
    artSource = ENDING_ART.rottenEggs;
  } else if (lastSummary?.wonWithTails && outcome === 'win') {
    artSource = ENDING_ART.tails;
  } else if (outcome === 'lose') {
    artSource = ENDING_ART.kozelLoss;
  } else {
    artSource = ENDING_ART.victory;
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onResume}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.artFrame}>
            <Image source={artSource} style={styles.artImg} resizeMode="cover" />
          </View>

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
              <Text style={styles.teamName}>{teams.teamAName}</Text>
              <Text style={[styles.bigNumber, { color: PALETTE.goldSoft }]}>
                {aWins}
              </Text>
            </View>
            <Text style={styles.colon}>:</Text>
            <View style={styles.teamCol}>
              <Text style={styles.teamName}>{teams.teamBName}</Text>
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

          <Pressable onPress={onBackToMenu} style={styles.menuLinkBtn}>
            <Text style={styles.menuLinkText}>☰  {t.backToMenuBtn}</Text>
          </Pressable>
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
  artFrame: {
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 2.5,
    borderColor: PALETTE.gold,
    overflow: 'hidden',
    marginBottom: 12,
    backgroundColor: PALETTE.feltDeep,
  },
  artImg: {
    width: 132,
    height: 132,
  },
  title: {
    color: PALETTE.goldSoft,
    fontSize: 22,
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
    marginTop: 16,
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
    marginTop: 18,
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
  menuLinkBtn: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  menuLinkText: {
    color: PALETTE.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
});
