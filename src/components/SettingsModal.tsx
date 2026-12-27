import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { createCard } from '../game/rules';
import {
  AiDifficulty,
  AiSeat,
  AiSpeed,
  EggsRule,
  Even30Rule,
  FourQueensRule,
  GameSettings,
  Language,
  ScoringMode,
  ShutoutRule,
  TopTrumpMode,
} from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';
import { CardBackPickerModal } from './CardBackPickerModal';
import { CardFacePickerModal } from './CardFacePickerModal';
import { CardBack, PlayingCard } from './PlayingCard';

interface SettingsModalProps {
  visible: boolean;
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onNewMatch?: () => void;
  showNewMatchButton?: boolean;
  onClose: () => void;
}

const PREVIEW_CARD = createCard('hearts', 'K');
const AI_SEATS: AiSeat[] = [2, 1, 3];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  settings,
  onUpdate,
  onNewMatch,
  showNewMatchButton = true,
  onClose,
}) => {
  const [facePickerOpen, setFacePickerOpen] = useState(false);
  const [backPickerOpen, setBackPickerOpen] = useState(false);

  const t = TRANSLATIONS[settings.language];

  const difficulties: AiDifficulty[] = ['easy', 'medium', 'hard'];
  const speeds: { key: AiSpeed; label: string }[] = [
    { key: 'fast', label: t.speedFast },
    { key: 'normal', label: t.speedNormal },
    { key: 'relaxed', label: t.speedRelaxed },
  ];
  const languages: { key: Language; label: string }[] = [
    { key: 'ru', label: 'Русский' },
    { key: 'en', label: 'English' },
  ];
  const scoringModes: { key: ScoringMode; label: string }[] = [
    { key: 'penalty', label: t.settingScoringPenalty },
    { key: 'win', label: t.settingScoringWin },
  ];
  const shutoutRules: { key: ShutoutRule; label: string }[] = [
    { key: 'sixPoints', label: t.settingShutoutSix },
    { key: 'dryKozel', label: t.settingShutoutDryKozel },
    { key: 'clearOpponentScore', label: t.settingShutoutClearScore },
  ];
  const eggsRules: { key: EggsRule; label: string }[] = [
    { key: 'titleOnly', label: t.settingEggsTitleOnly },
    { key: 'carryPlus2', label: t.settingEggsCarryPlus2 },
  ];
  const fourQueensOptions: { key: FourQueensRule; label: string }[] = [
    { key: 'off', label: t.settingFourQueensOff },
    { key: 'autoReshuffle', label: t.settingFourQueensReshuffle },
    { key: 'orderGame', label: t.settingFourQueensOrder },
  ];
  const topTrumps: { key: TopTrumpMode; label: string }[] = [
    { key: 'seven', label: t.settingTopTrumpSeven },
    { key: 'six', label: t.settingTopTrumpSix },
  ];
  const even30Options: { key: Even30Rule; label: string }[] = [
    { key: 'penalty4', label: t.settingEven30Penalty4 },
    { key: 'penalty2', label: t.settingEven30Penalty2 },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{t.settingsTitle}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            {/* Section 1: Card Appearance (each opens its own dedicated full-page picker) */}
            <Text style={styles.sectionHeader}>{t.settingsSectionAppearance}</Text>

            <Pressable
              onPress={() => setFacePickerOpen(true)}
              style={({ pressed }) => [
                styles.pickerRow,
                pressed && { opacity: 0.85 },
              ]}
            >
              <PlayingCard
                card={PREVIEW_CARD}
                trumpSuit="clubs"
                topTrumpMode={settings.topTrumpMode}
                language={settings.language}
                faceStyle={settings.cardFaceStyle}
                width={42}
                height={60}
                hideTrumpBadges
              />
              <View style={styles.pickerCopy}>
                <Text style={styles.pickerTitle}>{t.settingCardFace}</Text>
                <Text style={styles.pickerValue}>
                  {t.cardFaceLabels[settings.cardFaceStyle]}
                </Text>
                <Text style={styles.pickerSub} numberOfLines={1}>
                  {t.cardFaceDescs[settings.cardFaceStyle]}
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>

            <Pressable
              onPress={() => setBackPickerOpen(true)}
              style={({ pressed }) => [
                styles.pickerRow,
                pressed && { opacity: 0.85 },
              ]}
            >
              <CardBack
                width={42}
                height={60}
                backStyle={settings.cardBackStyle}
              />
              <View style={styles.pickerCopy}>
                <Text style={styles.pickerTitle}>{t.settingCardBack}</Text>
                <Text style={styles.pickerValue}>
                  {t.cardBackLabels[settings.cardBackStyle]}
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>

            {/* Section 2: Game Rules */}
            <Text style={styles.sectionHeader}>{t.settingsSectionRules}</Text>

            <Text style={styles.label}>{t.settingScoringMode}</Text>
            <View style={styles.segmented}>
              {scoringModes.map((item) => {
                const active = settings.scoringMode === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => onUpdate({ scoringMode: item.key })}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>{t.settingShutoutRule}</Text>
            <View style={styles.segmented}>
              {shutoutRules.map((item) => {
                const active = settings.shutoutRule === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => onUpdate({ shutoutRule: item.key })}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        styles.segmentTextSmall,
                        active && styles.segmentTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.helperText}>{t.settingShutoutDryKozelNote}</Text>

            <Text style={styles.label}>{t.settingEggsRule}</Text>
            <View style={styles.segmented}>
              {eggsRules.map((item) => {
                const active = settings.eggsRule === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => onUpdate({ eggsRule: item.key })}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        styles.segmentTextSmall,
                        active && styles.segmentTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>{t.settingFourQueens}</Text>
            <View style={styles.segmented}>
              {fourQueensOptions.map((item) => {
                const active = settings.fourQueensRule === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => onUpdate({ fourQueensRule: item.key })}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        styles.segmentTextSmall,
                        active && styles.segmentTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.helperText}>{t.settingFourQueensNote}</Text>

            <Text style={styles.label}>{t.settingTopTrump}</Text>
            <View style={styles.segmented}>
              {topTrumps.map((item) => {
                const active = settings.topTrumpMode === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => onUpdate({ topTrumpMode: item.key })}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.helperText}>{t.settingTopTrumpNote}</Text>

            <Text style={styles.label}>{t.settingEven30}</Text>
            <View style={styles.segmented}>
              {even30Options.map((item) => {
                const active = settings.even30Rule === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => onUpdate({ even30Rule: item.key })}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        styles.segmentTextSmall,
                        active && styles.segmentTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>{t.settingRedealUnder13}</Text>
                <Text style={styles.toggleDesc}>{t.settingRedealUnder13Desc}</Text>
              </View>
              <Switch
                value={settings.redealUnder13Points}
                onValueChange={(value) => onUpdate({ redealUnder13Points: value })}
                trackColor={{ false: '#234237', true: PALETTE.gold }}
                thumbColor={PALETTE.cardPaper}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>{t.settingAllowBlindThree}</Text>
                <Text style={styles.toggleDesc}>{t.settingAllowBlindThreeDesc}</Text>
              </View>
              <Switch
                value={settings.allowBlindThree}
                onValueChange={(value) => onUpdate({ allowBlindThree: value })}
                trackColor={{ false: '#234237', true: PALETTE.gold }}
                thumbColor={PALETTE.cardPaper}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>{t.settingAllowFourTableCards}</Text>
                <Text style={styles.toggleDesc}>{t.settingAllowFourTableCardsDesc}</Text>
              </View>
              <Switch
                value={settings.allowFourTableCards}
                onValueChange={(value) => onUpdate({ allowFourTableCards: value })}
                trackColor={{ false: '#234237', true: PALETTE.gold }}
                thumbColor={PALETTE.cardPaper}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>{t.settingSingleTrumpSwap}</Text>
                <Text style={styles.toggleDesc}>{t.settingSingleTrumpSwapDesc}</Text>
              </View>
              <Switch
                value={settings.allowSingleTrumpSwap}
                onValueChange={(value) => onUpdate({ allowSingleTrumpSwap: value })}
                trackColor={{ false: '#234237', true: PALETTE.gold }}
                thumbColor={PALETTE.cardPaper}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>{t.settingShowPreliminaryScore}</Text>
                <Text style={styles.toggleDesc}>
                  {t.settingShowPreliminaryScoreDesc}
                </Text>
              </View>
              <Switch
                value={settings.showPreliminaryRoundPoints}
                onValueChange={(value) =>
                  onUpdate({ showPreliminaryRoundPoints: value })
                }
                trackColor={{ false: '#234237', true: PALETTE.gold }}
                thumbColor={PALETTE.cardPaper}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>{t.settingQueenCatch}</Text>
                <Text style={styles.toggleDesc}>
                  {t.settingQueenCatchDesc(settings.topTrumpMode)}
                </Text>
              </View>
              <Switch
                value={settings.catchQueenOfClubsRule}
                onValueChange={(value) => onUpdate({ catchQueenOfClubsRule: value })}
                trackColor={{ false: '#234237', true: PALETTE.gold }}
                thumbColor={PALETTE.cardPaper}
              />
            </View>

            {/* Section 3: AI & Language */}
            <Text style={styles.sectionHeader}>{t.settingsSectionGameplay}</Text>

            <Text style={styles.label}>{t.settingAiDifficulty}</Text>
            <View style={styles.segmented}>
              {difficulties.map((diff) => {
                const active =
                  settings.aiSeatDifficulties[1] === diff &&
                  settings.aiSeatDifficulties[2] === diff &&
                  settings.aiSeatDifficulties[3] === diff;
                return (
                  <Pressable
                    key={diff}
                    onPress={() =>
                      onUpdate({
                        aiDifficulty: diff,
                        aiSeatDifficulties: { 1: diff, 2: diff, 3: diff },
                      })
                    }
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {t.aiDifficultyLabels[diff]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.perBotCard}>
              {AI_SEATS.map((seat) => (
                <View key={seat} style={styles.perBotRow}>
                  <Text style={styles.perBotName} numberOfLines={1}>
                    {t.seatNames[seat]}
                  </Text>
                  <View style={styles.perBotSeg}>
                    {difficulties.map((diff) => {
                      const active = settings.aiSeatDifficulties[seat] === diff;
                      return (
                        <Pressable
                          key={diff}
                          onPress={() =>
                            onUpdate({
                              aiSeatDifficulties: {
                                ...settings.aiSeatDifficulties,
                                [seat]: diff,
                              },
                            })
                          }
                          style={[
                            styles.perBotBtn,
                            active && styles.perBotBtnActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.perBotBtnText,
                              active && styles.perBotBtnTextActive,
                            ]}
                          >
                            {t.aiDifficultyLabels[diff]}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>

            <Text style={styles.label}>{t.settingAiSpeed}</Text>
            <View style={styles.segmented}>
              {speeds.map((item) => {
                const active = settings.aiSpeed === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => onUpdate({ aiSpeed: item.key })}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>{t.settingLanguage}</Text>
            <View style={styles.segmented}>
              {languages.map((item) => {
                const active = settings.language === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => onUpdate({ language: item.key })}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            {showNewMatchButton && onNewMatch && (
              <Pressable
                onPress={() => {
                  onNewMatch();
                  onClose();
                }}
                style={styles.dangerBtn}
              >
                <Text style={styles.dangerBtnText}>{t.newMatch}</Text>
              </Pressable>
            )}
            <Pressable onPress={onClose} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>{t.close}</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <CardFacePickerModal
        visible={facePickerOpen}
        selected={settings.cardFaceStyle}
        topTrumpMode={settings.topTrumpMode}
        language={settings.language}
        onSelect={(style) => onUpdate({ cardFaceStyle: style })}
        onClose={() => setFacePickerOpen(false)}
      />

      <CardBackPickerModal
        visible={backPickerOpen}
        selected={settings.cardBackStyle}
        language={settings.language}
        onSelect={(style) => onUpdate({ cardBackStyle: style })}
        onClose={() => setBackPickerOpen(false)}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 12, 8, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '90%',
    backgroundColor: PALETTE.surfacePanel,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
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
  scrollBody: {
    paddingBottom: 6,
  },
  sectionHeader: {
    color: PALETTE.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 12,
    marginBottom: 6,
  },
  label: {
    color: PALETTE.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 6,
  },
  helperText: {
    color: PALETTE.textMuted,
    fontSize: 11.5,
    marginTop: -6,
    marginBottom: 8,
    lineHeight: 15,
  },
  previewGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  previewTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 6,
  },
  previewTileActive: {
    borderColor: PALETTE.gold,
    backgroundColor: 'rgba(229, 185, 78, 0.14)',
  },
  previewLabel: {
    color: PALETTE.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  previewLabelActive: {
    color: PALETTE.goldSoft,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderRadius: 12,
    padding: 4,
    gap: 4,
    marginBottom: 10,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: PALETTE.gold,
  },
  segmentText: {
    color: PALETTE.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  segmentTextSmall: {
    fontSize: 11.5,
  },
  segmentTextActive: {
    color: '#191204',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: PALETTE.surfaceBorder,
  },
  toggleCopy: {
    flex: 1,
  },
  toggleTitle: {
    color: PALETTE.textPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  toggleDesc: {
    color: PALETTE.textMuted,
    fontSize: 11.5,
    marginTop: 3,
    lineHeight: 16,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  dangerBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: PALETTE.danger,
    backgroundColor: 'rgba(224, 72, 72, 0.14)',
  },
  dangerBtnText: {
    color: '#FF9E9E',
    fontSize: 14,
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
  perBotCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    padding: 8,
    gap: 6,
    marginBottom: 10,
  },
  perBotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  perBotName: {
    color: PALETTE.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    width: 74,
  },
  perBotSeg: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 8,
    padding: 2,
    gap: 3,
  },
  perBotBtn: {
    flex: 1,
    paddingVertical: 5,
    borderRadius: 6,
    alignItems: 'center',
  },
  perBotBtnActive: {
    backgroundColor: PALETTE.gold,
  },
  perBotBtnText: {
    color: PALETTE.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  perBotBtnTextActive: {
    color: '#191204',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 14,
    padding: 10,
    marginBottom: 8,
  },
  pickerCopy: {
    flex: 1,
  },
  pickerTitle: {
    color: PALETTE.textMuted,
    fontSize: 11.5,
    fontWeight: '700',
  },
  pickerValue: {
    color: PALETTE.goldSoft,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 1,
  },
  pickerSub: {
    color: PALETTE.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  chevron: {
    color: PALETTE.gold,
    fontSize: 26,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
});
