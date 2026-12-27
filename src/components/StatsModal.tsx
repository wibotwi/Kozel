import React, { useMemo } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getTeamDisplay } from '../game/teamDisplay';
import { Language } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { computeLifetimeStats, FinishedGameRecord } from '../storage/stats';
import { PALETTE } from '../theme/layout';

interface StatsModalProps {
  visible: boolean;
  language: Language;
  games: FinishedGameRecord[];
  onClear: () => void;
  onClose: () => void;
}

function formatDate(ts: number, language: Language): string {
  try {
    const d = new Date(ts);
    return d.toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const StatsModal: React.FC<StatsModalProps> = ({
  visible,
  language,
  games,
  onClear,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const stats = useMemo(() => computeLifetimeStats(games), [games]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{t.statsTitle}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {games.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyIcon}>🏆</Text>
                <Text style={styles.emptyText}>{t.statsEmpty}</Text>
              </View>
            ) : (
              <>
                {/* Key Stats Grid */}
                <View style={styles.grid}>
                  <View style={styles.statTile}>
                    <Text style={styles.statBig}>{stats.totalGames}</Text>
                    <Text style={styles.statLabel}>{t.statsGamesPlayed}</Text>
                  </View>
                  <View style={styles.statTile}>
                    <Text style={[styles.statBig, { color: PALETTE.goldSoft }]}>
                      {stats.wins} / {stats.losses}
                    </Text>
                    <Text style={styles.statLabel}>{t.statsWinsLosses}</Text>
                  </View>
                  <View style={styles.statTile}>
                    <Text style={[styles.statBig, { color: '#6DE39E' }]}>
                      {stats.winRate}%
                    </Text>
                    <Text style={styles.statLabel}>{t.statsWinRate}</Text>
                  </View>
                </View>

                <View style={styles.grid}>
                  <View style={styles.statTile}>
                    <Text style={styles.statMed}>🔥 {stats.currentStreak}</Text>
                    <Text style={styles.statLabel}>{t.statsStreak}</Text>
                  </View>
                  <View style={styles.statTile}>
                    <Text style={styles.statMed}>⭐ {stats.bestStreak}</Text>
                    <Text style={styles.statLabel}>{t.statsBestStreak}</Text>
                  </View>
                  <View style={styles.statTile}>
                    <Text style={styles.statMed}>✨ {stats.tailsWins}</Text>
                    <Text style={styles.statLabel}>{t.statsTailsWins}</Text>
                  </View>
                </View>

                <View style={styles.grid}>
                  <View style={styles.statTile}>
                    <Text style={styles.statMed}>🏆 {stats.dryKozelWins}</Text>
                    <Text style={styles.statLabel}>{t.statsDryKozelWins}</Text>
                  </View>
                  <View style={styles.statTile}>
                    <Text style={styles.statMed}>🥚 {stats.rottenEggsGiven}</Text>
                    <Text style={styles.statLabel}>{t.statsRottenGiven}</Text>
                  </View>
                  <View style={styles.statTile}>
                    <Text style={styles.statMed}>🤢 {stats.rottenEggsReceived}</Text>
                    <Text style={styles.statLabel}>{t.statsRottenReceived}</Text>
                  </View>
                </View>

                {/* Recent Games History */}
                <Text style={styles.sectionHeader}>{t.statsHistoryHeader}</Text>
                <View style={styles.historyList}>
                  {games.slice(0, 30).map((g) => {
                    const teams = getTeamDisplay(g.playerTeamColor, language);
                    return (
                      <View key={g.id} style={styles.historyRow}>
                        <View style={styles.historyTop}>
                          <View
                            style={[
                              styles.resultBadge,
                              g.playerWon ? styles.wonBadge : styles.lostBadge,
                            ]}
                          >
                            <Text style={styles.resultBadgeText}>
                              {g.playerWon ? t.statsWonTag : t.statsLostTag}
                            </Text>
                          </View>
                          <Text style={styles.historyScore}>
                            {teams.teamAName} {g.teamAScore} : {g.teamBScore}{' '}
                            {teams.teamBName}
                          </Text>
                          <Text style={styles.historyDate}>
                            {formatDate(g.timestamp, language)}
                          </Text>
                        </View>
                        <View style={styles.historyTags}>
                          <Text style={styles.metaChip}>
                            {t.scoreLabel[g.scoringMode]}
                          </Text>
                          <Text style={styles.metaChip}>
                            {t.topTrumpBadge[g.topTrumpMode]}
                          </Text>
                          {g.dryKozel && (
                            <Text style={[styles.metaChip, styles.goldChip]}>
                              🏆 {t.settingShutoutDryKozel}
                            </Text>
                          )}
                          {g.wonWithTails && (
                            <Text style={[styles.metaChip, styles.goldChip]}>
                              ✨ 14+
                            </Text>
                          )}
                          {g.gameEndTitle === 'blind' && (
                            <Text style={[styles.metaChip, styles.goldChip]}>
                              🙈 {language === 'ru' ? 'Слепые' : 'Blind'}
                            </Text>
                          )}
                          {g.gameEndTitle === 'oneEyed' && (
                            <Text style={[styles.metaChip, styles.goldChip]}>
                              👁 {language === 'ru' ? 'Одноглазые' : 'One-Eyed'}
                            </Text>
                          )}
                          {g.rottenEggs && (
                            <Text style={[styles.metaChip, styles.greenChip]}>
                              🥚 {language === 'ru' ? 'Тухлые яйца' : 'Rotten Eggs'}
                            </Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </>
            )}
          </ScrollView>

          <View style={styles.footer}>
            {games.length > 0 && (
              <Pressable onPress={onClear} style={styles.clearBtn}>
                <Text style={styles.clearBtnText}>{t.statsClearBtn}</Text>
              </Pressable>
            )}
            <Pressable onPress={onClose} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>{t.close}</Text>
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
    backgroundColor: 'rgba(2, 12, 8, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  sheet: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
    backgroundColor: PALETTE.surfacePanel,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(229, 185, 78, 0.35)',
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    color: PALETTE.goldSoft,
    fontSize: 20,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: PALETTE.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  body: {
    paddingBottom: 8,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 10,
  },
  emptyIcon: {
    fontSize: 42,
  },
  emptyText: {
    color: PALETTE.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  statTile: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  statBig: {
    color: PALETTE.textPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
  statMed: {
    color: PALETTE.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  statLabel: {
    color: PALETTE.textMuted,
    fontSize: 10.5,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 3,
  },
  sectionHeader: {
    color: PALETTE.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginTop: 12,
    marginBottom: 8,
  },
  historyList: {
    gap: 8,
  },
  historyRow: {
    backgroundColor: 'rgba(0, 0, 0, 0.24)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    padding: 10,
    gap: 6,
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resultBadge: {
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  wonBadge: {
    backgroundColor: 'rgba(34, 168, 107, 0.25)',
  },
  lostBadge: {
    backgroundColor: 'rgba(224, 72, 72, 0.25)',
  },
  resultBadgeText: {
    color: PALETTE.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  historyScore: {
    flex: 1,
    color: PALETTE.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  historyDate: {
    color: PALETTE.textMuted,
    fontSize: 10.5,
  },
  historyTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  metaChip: {
    color: PALETTE.textSecondary,
    backgroundColor: 'rgba(255,255,255,0.08)',
    fontSize: 10.5,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  goldChip: {
    color: PALETTE.goldSoft,
    backgroundColor: 'rgba(229, 185, 78, 0.2)',
  },
  greenChip: {
    color: '#D9F29B',
    backgroundColor: 'rgba(130, 170, 56, 0.24)',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  clearBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: PALETTE.danger,
    backgroundColor: 'rgba(224, 72, 72, 0.14)',
  },
  clearBtnText: {
    color: '#FF9E9E',
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: PALETTE.gold,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#191204',
    fontSize: 14,
    fontWeight: '800',
  },
});
