import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createCard } from '../game/rules';
import { CardFaceStyle, Language, TopTrumpMode } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE, useTableLayout } from '../theme/layout';
import { ALL_CARD_FACE_STYLES, PlayingCard } from './PlayingCard';

interface CardFacePickerModalProps {
  visible: boolean;
  selected: CardFaceStyle;
  topTrumpMode: TopTrumpMode;
  language: Language;
  onSelect: (style: CardFaceStyle) => void;
  onClose: () => void;
}

// Show Ace, King, Queen, Jack, and numbered 10 across all 4 suits
const SAMPLE_CARDS = [
  createCard('hearts', 'A'),
  createCard('spades', 'K'),
  createCard('clubs', 'Q'),
  createCard('diamonds', 'J'),
  createCard('hearts', '10'),
];

export const CardFacePickerModal: React.FC<CardFacePickerModalProps> = ({
  visible,
  selected,
  topTrumpMode,
  language,
  onSelect,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const layout = useTableLayout();

  // Compute crisp preview card size so all 5 cards fit side-by-side cleanly
  const containerWidth = Math.min(layout.width, 640) - 56;
  const cardWidth = Math.max(
    48,
    Math.min(82, Math.floor((containerWidth - 24) / 5))
  );
  const cardHeight = Math.round(cardWidth * 1.42);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.screen} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.backBtn} hitSlop={8}>
            <Text style={styles.backBtnText}>←</Text>
          </Pressable>
          <Text style={styles.title}>{t.settingCardFace}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listBody}
        >
          {ALL_CARD_FACE_STYLES.map((styleKey) => {
            const active = selected === styleKey;
            return (
              <Pressable
                key={styleKey}
                onPress={() => {
                  onSelect(styleKey);
                }}
                style={({ pressed }) => [
                  styles.styleCard,
                  active && styles.styleCardActive,
                  pressed && { opacity: 0.9 },
                ]}
              >
                <View style={styles.styleHeader}>
                  <View style={styles.styleCopy}>
                    <Text
                      style={[
                        styles.styleName,
                        active && styles.styleNameActive,
                      ]}
                    >
                      {t.cardFaceLabels[styleKey]}
                    </Text>
                    <Text style={styles.styleDesc}>
                      {t.cardFaceDescs[styleKey]}
                    </Text>
                  </View>
                  <View
                    style={[styles.radio, active && styles.radioActive]}
                  >
                    {active && <Text style={styles.radioCheck}>✓</Text>}
                  </View>
                </View>

                {/* Preview row: Ace, King, Queen, Jack, 10 */}
                <View style={styles.cardsRow}>
                  {SAMPLE_CARDS.map((card) => (
                    <PlayingCard
                      key={card.id}
                      card={card}
                      trumpSuit="clubs"
                      topTrumpMode={topTrumpMode}
                      language={language}
                      faceStyle={styleKey}
                      width={cardWidth}
                      height={cardHeight}
                      hideTrumpBadges
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: PALETTE.feltDeep,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.surfaceBorder,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: PALETTE.surfaceDark,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    color: PALETTE.goldSoft,
    fontSize: 20,
    fontWeight: '800',
  },
  title: {
    color: PALETTE.goldSoft,
    fontSize: 19,
    fontWeight: '800',
  },
  headerSpacer: {
    width: 38,
  },
  listBody: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    padding: 14,
    gap: 14,
    paddingBottom: 28,
  },
  styleCard: {
    backgroundColor: PALETTE.surfacePanel,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: PALETTE.surfaceBorder,
    padding: 14,
    gap: 12,
  },
  styleCardActive: {
    borderColor: PALETTE.gold,
    backgroundColor: 'rgba(229, 185, 78, 0.13)',
  },
  styleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  styleCopy: {
    flex: 1,
  },
  styleName: {
    color: PALETTE.textPrimary,
    fontSize: 16.5,
    fontWeight: '800',
  },
  styleNameActive: {
    color: PALETTE.goldSoft,
  },
  styleDesc: {
    color: PALETTE.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  radio: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: PALETTE.surfaceBorder,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    backgroundColor: PALETTE.gold,
    borderColor: PALETTE.gold,
  },
  radioCheck: {
    color: '#191204',
    fontSize: 15,
    fontWeight: '900',
  },
  cardsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
});
