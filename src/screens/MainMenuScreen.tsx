import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getTeamDisplay } from '../game/teamDisplay';
import { GameSettings, GameState } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { computeLifetimeStats, FinishedGameRecord } from '../storage/stats';
import { PALETTE, useTableLayout } from '../theme/layout';

const GOAT_EMBLEM = require('../../assets/icon.png');
const APP_VERSION: string = (require('../../app.json') as { expo: { version: string } }).expo.version;

interface MainMenuScreenProps {
  settings: GameSettings;
  savedGame: GameState | null;
  finishedGames: FinishedGameRecord[];
  onContinueGame: () => void;
  onStartNewGame: () => void;
  onOpenStats: () => void;
  onOpenOptions: () => void;
  onOpenRules: () => void;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  settings,
  savedGame,
  finishedGames,
  onContinueGame,
  onStartNewGame,
  onOpenStats,
  onOpenOptions,
  onOpenRules,
}) => {
  const t = TRANSLATIONS[settings.language];
  const layout = useTableLayout();
  const stats = computeLifetimeStats(finishedGames);

  const savedTeams = savedGame
    ? getTeamDisplay(savedGame.settings.playerTeamColor, settings.language)
    : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingVertical: layout.isTablet ? 36 : 22 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, { maxWidth: layout.isTablet ? 480 : 380 }]}>
          {/* Emblem & Title */}
          <View style={styles.hero}>
            <View style={[styles.emblemWrap, layout.isTablet && styles.emblemWrapTablet]}>
              <Image
                source={GOAT_EMBLEM}
                style={[styles.emblem, layout.isTablet && styles.emblemTablet]}
                resizeMode="cover"
              />
            </View>
            <Text style={[styles.title, layout.isTablet && styles.titleTablet]}>
              {t.appTitle}
            </Text>
            <Text style={styles.subtitle}>{t.menuSubtitle}</Text>
          </View>

          {/* Menu Buttons */}
          <View style={styles.menuStack}>
            {savedGame && savedTeams && (
              <Pressable
                onPress={onContinueGame}
                style={({ pressed }) => [
                  styles.primaryMenuBtn,
                  pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
                ]}
              >
                <Text style={styles.primaryMenuTitle}>▶  {t.menuContinueGame}</Text>
                <Text style={styles.savedPreview}>
                  {t.round} {savedGame.roundNumber} · {savedTeams.teamAName}{' '}
                  {savedGame.teamAScore}/{savedGame.settings.matchScoreLimit} :{' '}
                  {savedGame.teamBScore}/{savedGame.settings.matchScoreLimit}{' '}
                  {savedTeams.teamBName} · 🏆 {savedGame.teamAGamesWon}:
                  {savedGame.teamBGamesWon}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={onStartNewGame}
              style={({ pressed }) => [
                savedGame ? styles.secondaryMenuBtn : styles.primaryMenuBtn,
                pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
              ]}
            >
              <Text
                style={
                  savedGame ? styles.secondaryMenuTitle : styles.primaryMenuTitle
                }
              >
                🃏  {t.menuStartNewGame}
              </Text>
            </Pressable>

            <Pressable
              onPress={onOpenStats}
              style={({ pressed }) => [
                styles.secondaryMenuBtn,
                pressed && { opacity: 0.88 },
              ]}
            >
              <View style={styles.btnRow}>
                <Text style={styles.secondaryMenuTitle}>🏆  {t.menuStats}</Text>
                {stats.totalGames > 0 && (
                  <View style={styles.statsPill}>
                    <Text style={styles.statsPillText}>
                      {stats.wins}W · {stats.losses}L ({stats.winRate}%)
                    </Text>
                  </View>
                )}
              </View>
            </Pressable>

            <View style={styles.twoColRow}>
              <Pressable
                onPress={onOpenOptions}
                style={({ pressed }) => [
                  styles.compactMenuBtn,
                  pressed && { opacity: 0.88 },
                ]}
              >
                <Text style={styles.compactMenuText}>⚙  {t.menuOptions}</Text>
              </Pressable>

              <Pressable
                onPress={onOpenRules}
                style={({ pressed }) => [
                  styles.compactMenuBtn,
                  pressed && { opacity: 0.88 },
                ]}
              >
                <Text style={styles.compactMenuText}>?  {t.menuRules}</Text>
              </Pressable>
            </View>
          </View>
          <Text style={styles.versionTag}>v{APP_VERSION}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: PALETTE.feltDeep,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  container: {
    width: '100%',
    alignItems: 'center',
  },
  hero: {
    alignItems: 'center',
    marginBottom: 28,
  },
  emblemWrap: {
    width: 132,
    height: 132,
    borderRadius: 34,
    borderWidth: 2.5,
    borderColor: PALETTE.gold,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 10,
    marginBottom: 14,
  },
  emblemWrapTablet: {
    width: 164,
    height: 164,
    borderRadius: 42,
  },
  emblem: {
    width: 132,
    height: 132,
  },
  emblemTablet: {
    width: 164,
    height: 164,
  },
  title: {
    color: PALETTE.goldSoft,
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 1,
  },
  titleTablet: {
    fontSize: 44,
  },
  subtitle: {
    color: PALETTE.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  menuStack: {
    width: '100%',
    gap: 12,
  },
  primaryMenuBtn: {
    width: '100%',
    backgroundColor: PALETTE.gold,
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryMenuTitle: {
    color: '#191204',
    fontSize: 17,
    fontWeight: '900',
  },
  savedPreview: {
    color: 'rgba(25, 18, 4, 0.78)',
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  secondaryMenuBtn: {
    width: '100%',
    backgroundColor: PALETTE.feltMid,
    borderWidth: 1.5,
    borderColor: 'rgba(229, 185, 78, 0.38)',
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  secondaryMenuTitle: {
    color: PALETTE.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  statsPill: {
    backgroundColor: 'rgba(229, 185, 78, 0.2)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statsPillText: {
    color: PALETTE.goldSoft,
    fontSize: 11.5,
    fontWeight: '800',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  compactMenuBtn: {
    flex: 1,
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  compactMenuText: {
    color: PALETTE.textSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  versionTag: {
    color: 'rgba(255, 255, 255, 0.36)',
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 18,
  },
});
