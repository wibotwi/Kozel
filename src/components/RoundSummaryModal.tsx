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
  const isDryKozel = summary.dryKozelWinner !== null;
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

  const isGoodForPlayer =
    summary.dryKozelWinner !== null
      ? summary.dryKozelWinner === 'A'
      : summary.clearedScoreTeam !== null
        ? summary.roundWinnerTeam === 'A'
        : summary.scoringMode === 'win'
          ? summary.scoredTeam === 'A'
          : summary.scoredTeam === 'B';

  const teamAFill = Math.min(100, Math.round((state.teamAScore / limit) * 100));
  const teamBFill = Math.min(100, Math.round((state.teamBScore / limit) * 100));

  // Choose ending artwork(s) when a game ends or Dry Kozel hits
  const showGameSection = isGameOver || isDryKozel;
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
  } else if (isDryKozel) {
    endingImages.push({
      key: 'dry',
      source:
        summary.dryKozelWinner === 'A'
          ? ENDING_ART.victory
          : ENDING_ART.kozelLoss,
    });
  }

  // Top game-level headline (no duplicated badges or subtitles)
  const gameHeadline = isGameOver && gameWinnerName
    ? summary.wonWithTails
      ? t.gameOverWinWithTailsTitle(gameWinnerName)
      : t.gameOverWinTitle(gameWinnerName)
    : dryWinnerName
      ? `${t.reasonDryKozel} — ${dryWinnerName}`
      : null;

  // Single combined loser titles line (Blind / One-Eyed / Rotten Eggs)
  const loserStatusLine =
    isGameOver && gameLoserName
      ? t.gameOverLoserSummary(
          gameLoserName,
          summary.gameEndTitle,
          summary.rottenEggsTeam !== null
        )
      : null;

  // Single unified deal outcome line: "<reason> → <delta>"
  let dealDelta = '';
  if (dryWinnerName) {
    dealDelta = t.dryKozelAwardText(dryWinnerName);
  } else if (clearedTeamName) {
    dealDelta = t.clearedScoreAwardText(clearedTeamName);
  } else if (scoredTeamName && summary.scoreAwarded > 0) {
    dealDelta = t.scoreAdded(
      scoredTeamName,
      summary.scoreAwarded,
      summary.scoringMode
    );
  } else if (summary.eggsCarriedNext > 0) {
    dealDelta = `+${summary.eggsCarriedNext}`;
  }

  const dealOutcomeLine = dealDelta
    ? `${reasonLabels[summary.reason]} → ${dealDelta}`
    : reasonLabels[summary.reason];

  const hasDeltaColor =
    Boolean(dryWinnerName || clearedTeamName) ||
    (Boolean(scoredTeamName) && summary.scoreAwarded > 0);

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* === SECTION 1: GAME RESULT (only when a game is won or Dry Kozel hits) === */}
            {showGameSection && (
              <View style={styles.gameSection}>
                {endingImages.length > 0 && (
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

                {gameHeadline && (
                  <Text
                    style={[
                      styles.gameTitle,
                      {
                        color:
                          (isGameOver ? playerWonGame : summary.dryKozelWinner === 'A')
                            ? PALETTE.goldSoft
                            : '#FF8A8A',
                      },
                    ]}
                  >
                    {gameHeadline}
                  </Text>
                )}

                {loserStatusLine && (
                  <Text style={styles.loserLine}>{loserStatusLine}</Text>
                )}

                <View style={styles.seriesScoreRow}>
                  <Text style={styles.seriesScoreLabel}>
                    {t.overallSeriesScore}:
                  </Text>
                  <View
                    style={[styles.teamDot, { backgroundColor: teams.teamAColor }]}
                  />
                  <Text style={styles.seriesScoreNums}>
                    {state.teamAGamesWon} : {state.teamBGamesWon}
                  </Text>
                  <View
                    style={[styles.teamDot, { backgroundColor: teams.teamBColor }]}
                  />
                </View>

                <View style={styles.sectionDivider} />
              </View>
            )}

            {/* === SECTION 2: DEAL / ROUND SUMMARY === */}
            <Text style={showGameSection ? styles.dealSectionHeader : styles.roundOnlyTitle}>
              {showGameSection
                ? t.dealSectionTitle
                : `${t.dealSectionTitle} #${summary.roundNumber}`}
            </Text>

            {/* Unified Reason → Points delta */}
            <View
              style={[
                styles.outcomePill,
                hasDeltaColor &&
                  (isGoodForPlayer ? styles.outcomeGood : styles.outcomeBad),
              ]}
            >
              <Text style={styles.outcomeText}>{dealOutcomeLine}</Text>
            </View>

            {/* Compact single-row Deal Score: Team A  20 : 0  Team B */}
            <View style={styles.dealScoreBox}>
              <View style={styles.dealScoreLine}>
                <Text style={styles.dealTeamName} numberOfLines={1}>
                  {teams.teamAName}
                </Text>
                <Text style={styles.dealBigScore}>
                  {summary.teamAPoints} : {summary.teamBPoints}
                </Text>
                <Text style={[styles.dealTeamName, styles.dealTeamRight]} numberOfLines={1}>
                  {teams.teamBName}
                </Text>
              </View>
              <Text style={styles.dealTricksSub}>
                {t.tricks}: {summary.teamATricks} : {summary.teamBTricks}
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

            {/* Series score footer for regular mid-game rounds */}
            {!showGameSection && (
              <View style={styles.midGameFooter}>
                <Text style={styles.seriesScoreLabel}>
                  {t.overallSeriesScore}:
                </Text>
                <View
                  style={[styles.teamDot, { backgroundColor: teams.teamAColor }]}
                />
                <Text style={styles.seriesScoreNums}>
                  {state.teamAGamesWon} : {state.teamBGamesWon}
                </Text>
                <View
                  style={[styles.teamDot, { backgroundColor: teams.teamBColor }]}
                />
              </View>
            )}
          </ScrollView>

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
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: PALETTE.surfacePanel,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.35)',
    padding: 18,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: 4,
  },
  gameSection: {
    width: '100%',
    alignItems: 'center',
  },
  artRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
    justifyContent: 'center',
  },
  artFrame: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 2.5,
    borderColor: PALETTE.gold,
    overflow: 'hidden',
    backgroundColor: PALETTE.feltDeep,
  },
  artFrameCompact: {
    width: 92,
    height: 92,
    borderRadius: 46,
  },
  artImg: {
    width: 108,
    height: 108,
  },
  artImgCompact: {
    width: 92,
    height: 92,
  },
  gameTitle: {
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
  },
  loserLine: {
    marginTop: 5,
    color: '#F3DFA0',
    fontSize: 13.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  seriesScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 9,
  },
  midGameFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  seriesScoreLabel: {
    color: PALETTE.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  seriesScoreNums: {
    color: PALETTE.goldSoft,
    fontSize: 15,
    fontWeight: '900',
  },
  teamDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionDivider: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(229, 185, 78, 0.28)',
    marginTop: 14,
    marginBottom: 12,
  },
  dealSectionHeader: {
    color: PALETTE.textMuted,
    fontSize: 11.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  roundOnlyTitle: {
    color: PALETTE.goldSoft,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 10,
  },
  outcomePill: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  outcomeGood: {
    backgroundColor: 'rgba(34, 168, 107, 0.15)',
    borderColor: 'rgba(34, 168, 107, 0.5)',
  },
  outcomeBad: {
    backgroundColor: 'rgba(224, 72, 72, 0.15)',
    borderColor: 'rgba(224, 72, 72, 0.5)',
  },
  outcomeText: {
    color: PALETTE.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  dealScoreBox: {
    width: '100%',
    marginTop: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignItems: 'center',
  },
  dealScoreLine: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dealTeamName: {
    flex: 1,
    color: PALETTE.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  dealTeamRight: {
    textAlign: 'right',
  },
  dealBigScore: {
    color: PALETTE.textPrimary,
    fontSize: 22,
    fontWeight: '900',
    marginHorizontal: 8,
  },
  dealTricksSub: {
    color: PALETTE.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  barsSection: {
    width: '100%',
    gap: 8,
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
    marginTop: 14,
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
