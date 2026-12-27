import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getOrderedTrumpCards } from '../game/rules';
import {
  CardFaceStyle,
  Even30Rule,
  Language,
  ScoringMode,
  ShutoutRule,
  Suit,
  TopTrumpMode,
} from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';
import { PlayingCard } from './PlayingCard';

interface RulesModalProps {
  visible: boolean;
  language: Language;
  trumpSuit: Suit;
  topTrumpMode: TopTrumpMode;
  even30Rule: Even30Rule;
  scoringMode: ScoringMode;
  shutoutRule: ShutoutRule;
  faceStyle: CardFaceStyle;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({
  visible,
  language,
  trumpSuit,
  topTrumpMode,
  even30Rule,
  scoringMode,
  shutoutRule,
  faceStyle,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const trumps = getOrderedTrumpCards(trumpSuit, topTrumpMode);
  const scoringBullets = t.rulesScoringBullets(
    topTrumpMode,
    even30Rule === 'penalty4',
    scoringMode,
    shutoutRule
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{t.rulesTitle}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            <Text style={styles.sectionTitle}>{t.rulesOverviewTitle}</Text>
            <Text style={styles.paragraph}>{t.rulesOverviewBody}</Text>

            <Text style={styles.sectionTitle}>{t.rulesTrumpSelectionTitle}</Text>
            <View style={styles.bullets}>
              {t.rulesTrumpSelectionBullets.map((line, i) => (
                <Text key={i} style={styles.bulletLine}>
                  {line}
                </Text>
              ))}
            </View>

            <Text style={styles.sectionTitle}>{t.rulesTrumpsTitle(trumps.length)}</Text>
            <Text style={styles.note}>{t.rulesTrumpsNote(topTrumpMode)}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.trumpStrip}
            >
              {trumps.map((card, index) => (
                <View key={card.id} style={styles.trumpItem}>
                  <Text style={styles.trumpRankIndex}>#{index + 1}</Text>
                  <PlayingCard
                    card={card}
                    trumpSuit={trumpSuit}
                    topTrumpMode={topTrumpMode}
                    language={language}
                    faceStyle={faceStyle}
                    width={52}
                    height={74}
                  />
                </View>
              ))}
            </ScrollView>

            <Text style={styles.sectionTitle}>{t.rulesPointsTitle}</Text>
            <View style={styles.infoCard}>
              <Text style={styles.infoCardText}>{t.rulesPointsBody}</Text>
            </View>

            <Text style={styles.sectionTitle}>{t.rulesScoringTitle(scoringMode)}</Text>
            <View style={styles.bullets}>
              {scoringBullets.map((line, i) => (
                <Text key={i} style={styles.bulletLine}>
                  • {line}
                </Text>
              ))}
            </View>
          </ScrollView>

          <Pressable onPress={onClose} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>{t.close}</Text>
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
    padding: 16,
  },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '88%',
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
    marginBottom: 12,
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
    paddingBottom: 12,
  },
  sectionTitle: {
    color: PALETTE.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
  },
  paragraph: {
    color: PALETTE.textSecondary,
    fontSize: 13.5,
    lineHeight: 20,
  },
  note: {
    color: PALETTE.goldSoft,
    fontSize: 12.5,
    marginBottom: 8,
  },
  trumpStrip: {
    paddingVertical: 6,
    gap: 8,
  },
  trumpItem: {
    alignItems: 'center',
    gap: 4,
  },
  trumpRankIndex: {
    color: PALETTE.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  infoCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
  },
  infoCardText: {
    color: PALETTE.goldSoft,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  bullets: {
    gap: 6,
  },
  bulletLine: {
    color: PALETTE.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  primaryBtn: {
    marginTop: 10,
    backgroundColor: PALETTE.gold,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#191204',
    fontSize: 15,
    fontWeight: '800',
  },
});
