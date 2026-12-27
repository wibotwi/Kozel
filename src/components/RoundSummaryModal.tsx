import React from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getTeamDisplay } from '../game/teamDisplay';
import { GameState, RoundEndReason } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';

const ENDING_ART = {
  tails: require('../../assets/endings/tails.jpg'),
  rottenEggs: require('../../assets/endings/rotten_eggs.jpg'),
  victory: require('../../assets/endings/victory.jpg'),
  kozelLoss: require('../../assets/endings/kozel_loss.jpg'),
};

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

  const lang = state.settings.language;
  const t = TRANSLATIONS[lang];
  const teams = getTeamDisplay(state.settings.playerTeamColor, lang);
  const limit = state.settings.matchScoreLimit;
  const isGameOver = state.phase === 'gameOver';
  const playerWonGame = summary.gameWinner === 'A';

  const reasonLabels: Record<RoundEndReason, string> = {
    normal: t.reasonNormal,
    under30: t.reasonUnder30,
    shutout: t.reasonShutout,
    dryKozel: t.reasonDryKozel,
    clearScore: t.reasonClearScore,
    eggs: t.reasonEggs,
    queenCaught: t.reasonQueenCaught(state.roundTopTrumpMode),
    fourQueensFailed: t.reasonFourQueensFailed,
  };

  const title = isGameOver
    ? playerWonGame
      ? t.gameOverWinTitle(teams.teamAName)
      : t.gameOverLoseTitle(teams.teamAName)
    : `${t.roundOverTitle} #${summary.roundNumber}`;

  const scoredTeamName =
    summary.scoredTeam === 'A'
      ? teams.teamAName
      : summary.scoredTeam === 'B'
        ? teams.teamBName
        : null;

  const dryWinnerName =
    summary.dryKozelWinner === 'A'
      ? teams.teamAName
      : summary.dryKozelWinner === 'B'
        ? teams.teamBName
        : null;

  const clearedTeamName =
    summary.clearedScoreTeam === 'A'
      ? teams.teamAName
      : summary.clearedScoreTeam === 'B'
        ? teams.teamBName
        : null;

  const gameWinnerName =
    summary.gameWinner === 'A'
      ? teams.teamAName
      : summary.gameWinner === 'B'
        ? teams.teamBName
        : null;

  const gameLoserName =
    summary.gameWinner === 'A'
      ? teams.teamBName
      : summary.gameWinner === 'B'
        ? teams.teamAName
        : null;

  const rottenLoserName =
    summary.rottenEggsTeam === 'A'
      ? teams.teamAName
      : summary.rottenEggsTeam === 'B'
        ? teams.teamBName
        : null;

  const isGoodForPlayer =
    summary.scoringMode === 'win'
      ? summary.scoredTeam === 'A'
      : summary.scoredTeam === 'B';

  const teamAFill = Math.min(100, Math.round((state.teamAScore / limit) * 100));
  const teamBFill = Math.min(100, Math.round((state.teamBScore / limit) * 100));

  // Choose ending artwork(s) when a game ends or Dry Kozel hits
  const showPictures = isGameOver || summary.dryKozelWinner !== null;
  const endingImages: { key: string; source: number }[] = [];
  if (isGameOver) {
    if (summary.wonWithTails) {
      endingImages.push({ key: 'tails', source: ENDING_ART.tails });
    }
    if (summary.rottenEggsTeam) {
      endingImages.push({ key: 'rotten', source: ENDING_ART.rottenEggs });
    }
    if (endingImages.length === 0) {
      endingImages.push({
        key: playerWonGame ? 'win' : 'loss',
        source: playerWonGame ? ENDING_ART.victory : ENDING_ART.kozelLoss,
      });
    }
  } else if (summary.dryKozelWinner) {
    endingImages.push({
      key: 'dry',
      source:
        summary.dryKozelWinner === 'A'
          ? ENDING_ART.victory
          : ENDING_ART.kozelLoss,
    });
  }

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* End-of-Game / Dry Kozel Artwork */}
            {showPictures && endingImages.length > 0 && (
              <View style={styles.artRow}>
                {endingImages.map((art) => (
                  <View
                    key={art.key}
                    style={[
                      styles.artFrame,
                      endingImages.length > 1 && styles.artFrameCompact,
                    ]}
                  >
                    <Image
                      source={art.source}
                      style={[
                        styles.artImg,
                        endingImages.length > 1 && styles.artImgCompact,
                      ]}
                      resizeMode="cover"
                    />
                  </View>
                ))}
              </View>
            )}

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
                  ? t.gameOverWinDesc(
                      summary.scoringMode,
                      teams.teamAName,
                      teams.teamBName
                    )
                  : t.gameOverLoseDesc(
                      summary.scoringMode,
                      teams.teamAName,
                      teams.teamBName
                    )}
              </Text>
            )}

            {/* Special Game-End Titles: «С хвостами», «Слепые» (12:0/14:0), «Одноглазые» (12:2/14:2), «Тухлые яйца» */}
            {isGameOver && summary.wonWithTails && gameWinnerName && (
              <View style={styles.specialTailsPill}>
                <Text style={styles.specialTailsText}>
                  🐐 {t.wonWithTailsBadge(gameWinnerName)}
                </Text>
              </View>
            )}

            {isGameOver && summary.gameEndTitle === 'blind' && gameLoserName && (
              <View style={styles.specialTailsPill}>
                <Text style={styles.specialTailsText}>
                  🙈 {t.blindTitleBadge(gameLoserName)}
                </Text>
              </View>
            )}

            {isGameOver && summary.gameEndTitle === 'oneEyed' && gameLoserName && (
              <View style={styles.specialTailsPill}>
                <Text style={styles.specialTailsText}>
                  👁 {t.oneEyedTitleBadge(gameLoserName)}
                </Text>
              </View>
            )}

            {isGameOver && rottenLoserName && (
              <View style={styles.specialRottenPill}>
                <Text style={styles.specialRottenText}>
                  🥚 {t.rottenEggsBadge(rottenLoserName)}
                </Text>
              </View>
            )}

            <View style={styles.reasonPill}>
              <Text style={styles.reasonText}>{reasonLabels[summary.reason]}</Text>
            </View>

            {/* Points & Tricks Comparison */}
            <View style={styles.scoreRow}>
              <View style={styles.scoreCol}>
                <Text style={styles.colTeam}>{teams.teamAName}</Text>
                <Text style={styles.colBig}>{summary.teamAPoints}</Text>
                <Text style={styles.colSub}>
                  {t.tricks}: {summary.teamATricks}
                </Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.scoreCol}>
                <Text style={styles.colTeam}>{teams.teamBName}</Text>
                <Text style={styles.colBig}>{summary.teamBPoints}</Text>
                <Text style={styles.colSub}>
                  {t.tricks}: {summary.teamBTricks}
                </Text>
              </View>
            </View>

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

            {clearedTeamName && (
              <View
                style={[
                  styles.awardBox,
                  summary.roundWinnerTeam === 'A'
                    ? styles.awardBoxGood
                    : styles.awardBoxBad,
                ]}
              >
                <Text style={styles.awardText}>
                  {t.clearedScoreAwardText(clearedTeamName)}
                </Text>
              </View>
            )}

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
                🏆 {t.gamesWonLabel}: {teams.teamAName} {state.teamAGamesWon} :{' '}
                {state.teamBGamesWon} {teams.teamBName}
              </Text>
            </View>

            {/* Current Game Progress Bars (0..12+) */}
            <View style={styles.barsSection}>
              <View style={styles.barGroup}>
                <View style={styles.barHeader}>
                  <Text style={styles.barLabel}>
                    {teams.teamAName} ({t.scoreLabel[summary.scoringMode]})
                  </Text>
                  <Text style={styles.barValue}>
                    {state.teamAScore} / {limit}
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${teamAFill}%`, backgroundColor: teams.teamAColor },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.barGroup}>
                <View style={styles.barHeader}>
                  <Text style={styles.barLabel}>
                    {teams.teamBName} ({t.scoreLabel[summary.scoringMode]})
                  </Text>
                  <Text style={styles.barValue}>
                    {state.teamBScore} / {limit}
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${teamBFill}%`, backgroundColor: teams.teamBColor },
                    ]}
                  />
                </View>
              </View>
            </View>
          </ScrollView>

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
    backgroundColor: 'rgba(2, 12, 8, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 430,
    maxHeight: '90%',
    backgroundColor: PALETTE.surfacePanel,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.35)',
    padding: 18,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: 6,
  },
  artRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
    justifyContent: 'center',
  },
  artFrame: {
    width: 122,
    height: 122,
    borderRadius: 61,
    borderWidth: 2.5,
    borderColor: PALETTE.gold,
    overflow: 'hidden',
    backgroundColor: PALETTE.feltDeep,
  },
  artFrameCompact: {
    width: 102,
    height: 102,
    borderRadius: 51,
  },
  artImg: {
    width: 122,
    height: 122,
  },
  artImgCompact: {
    width: 102,
    height: 102,
  },
  title: {
    color: PALETTE.goldSoft,
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  matchDesc: {
    color: PALETTE.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 5,
    lineHeight: 18,
  },
  specialTailsPill: {
    marginTop: 9,
    backgroundColor: 'rgba(229, 185, 78, 0.22)',
    borderWidth: 1.5,
    borderColor: PALETTE.gold,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  specialTailsText: {
    color: PALETTE.goldSoft,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  specialRottenPill: {
    marginTop: 7,
    backgroundColor: 'rgba(130, 170, 56, 0.22)',
    borderWidth: 1.5,
    borderColor: '#9CC64B',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  specialRottenText: {
    color: '#D9F29B',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  reasonPill: {
    marginTop: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  reasonText: {
    color: PALETTE.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  scoreRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 14,
    paddingVertical: 11,
  },
  scoreCol: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 42,
    backgroundColor: PALETTE.surfaceBorder,
  },
  colTeam: {
    color: PALETTE.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  colBig: {
    color: PALETTE.textPrimary,
    fontSize: 27,
    fontWeight: '900',
    marginVertical: 2,
  },
  colSub: {
    color: PALETTE.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
  awardBox: {
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  awardBoxGood: {
    backgroundColor: 'rgba(34, 168, 107, 0.16)',
    borderColor: '#22A86B',
  },
  awardBoxBad: {
    backgroundColor: 'rgba(224, 72, 72, 0.16)',
    borderColor: PALETTE.danger,
  },
  awardText: {
    color: PALETTE.textPrimary,
    fontSize: 13,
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
    marginTop: 10,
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
    gap: 8,
    marginTop: 10,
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
    marginTop: 12,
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
    fontSize: 14,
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
    fontSize: 14.5,
    fontWeight: '800',
  },
});
