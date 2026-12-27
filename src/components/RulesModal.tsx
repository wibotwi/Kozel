import React, { useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getOrderedTrumpCards } from '../game/rules';
import { GameSettings, Suit } from '../game/types';
import {
  getLocalizedRulesContent,
  RulesSectionId,
} from '../i18n/rulesContent';
import { PALETTE } from '../theme/layout';
import { PlayingCard } from './PlayingCard';

interface RulesModalProps {
  visible: boolean;
  settings: GameSettings;
  trumpSuit: Suit;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({
  visible,
  settings,
  trumpSuit,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<RulesSectionId>('basics');
  const bodyScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const content = getLocalizedRulesContent(settings.language, settings);
  const trumps = getOrderedTrumpCards(trumpSuit, settings.topTrumpMode);

  const handleSelectTab = (tabId: RulesSectionId) => {
    setActiveTab(tabId);
    bodyScrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{content.modalTitle}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          {/* Navigational Menu Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.navBar}
            contentContainerStyle={styles.navBarContent}
          >
            {content.tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => handleSelectTab(tab.id)}
                  style={[styles.navPill, active && styles.navPillActive]}
                >
                  <Text style={[styles.navPillText, active && styles.navPillTextActive]}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Active Chapter Body */}
          <ScrollView
            ref={bodyScrollRef}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {activeTab === 'basics' && (
              <View style={styles.sectionStack}>
                {content.basics.blocks.map((block, idx) => (
                  <View key={idx} style={styles.blockCard}>
                    <Text style={styles.blockTitle}>{block.heading}</Text>
                    {block.bullets?.map((line, i) => (
                      <Text key={i} style={styles.bulletLine}>
                        • {line}
                      </Text>
                    ))}
                  </View>
                ))}
                <View style={styles.highlightCard}>
                  <Text style={styles.highlightTitle}>
                    {content.basics.cardValuesTitle}
                  </Text>
                  <Text style={styles.highlightBody}>
                    {content.basics.cardValuesBody}
                  </Text>
                </View>
              </View>
            )}

            {activeTab === 'trumps' && (
              <View style={styles.sectionStack}>
                <View style={styles.blockCard}>
                  <Text style={styles.blockTitle}>
                    {content.trumps.stripTitle(trumps.length)}
                  </Text>
                  <Text style={styles.note}>{content.trumps.stripNote}</Text>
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
                          topTrumpMode={settings.topTrumpMode}
                          language={settings.language}
                          faceStyle={settings.cardFaceStyle}
                          width={50}
                          height={72}
                        />
                      </View>
                    ))}
                  </ScrollView>
                </View>

                {content.trumps.blocks.map((block, idx) => (
                  <View key={idx} style={styles.blockCard}>
                    <Text style={styles.blockTitle}>{block.heading}</Text>
                    {block.bullets?.map((line, i) => (
                      <Text key={i} style={styles.bulletLine}>
                        {line.startsWith('•') ? line : `• ${line}`}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            )}

            {activeTab === 'scoring' && (
              <View style={styles.sectionStack}>
                <View style={styles.highlightCard}>
                  <Text style={styles.highlightBody}>
                    {content.scoring.activeModeBanner}
                  </Text>
                </View>

                {content.scoring.blocks.map((block, idx) => (
                  <View key={idx} style={styles.blockCard}>
                    <Text style={styles.blockTitle}>{block.heading}</Text>
                    {block.bullets?.map((line, i) => (
                      <Text key={i} style={styles.bulletLine}>
                        • {line}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            )}

            {activeTab === 'titles' && (
              <View style={styles.sectionStack}>
                <Text style={styles.introNote}>{content.titles.intro}</Text>
                {content.titles.items.map((item, idx) => (
                  <View key={idx} style={styles.titleCard}>
                    <View style={styles.titleCardHeader}>
                      <Text style={styles.titleIcon}>{item.icon}</Text>
                      <Text style={styles.titleName}>{item.name}</Text>
                    </View>
                    <Text style={styles.bulletLine}>{item.desc}</Text>
                  </View>
                ))}
              </View>
            )}

            {activeTab === 'variations' && (
              <View style={styles.sectionStack}>
                <Text style={styles.introNote}>{content.variations.intro}</Text>
                {content.variations.items.map((item, idx) => (
                  <View key={idx} style={styles.variationCard}>
                    <View style={styles.variationHeader}>
                      <Text style={styles.variationTitle}>{item.title}</Text>
                      <View
                        style={[
                          styles.statusChip,
                          item.isEnabled === false && styles.statusChipMuted,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusChipText,
                            item.isEnabled === false && styles.statusChipTextMuted,
                          ]}
                        >
                          {item.currentValue}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.bulletLine}>{item.desc}</Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          <Pressable onPress={onClose} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>{content.closeBtn}</Text>
          </Pressable>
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
    padding: 14,
  },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '90%',
    backgroundColor: PALETTE.surfacePanel,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    padding: 16,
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
  navBar: {
    flexGrow: 0,
    marginBottom: 12,
  },
  navBarContent: {
    gap: 6,
    paddingVertical: 2,
  },
  navPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  navPillActive: {
    backgroundColor: PALETTE.gold,
    borderColor: PALETTE.goldSoft,
  },
  navPillText: {
    color: PALETTE.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  navPillTextActive: {
    color: '#191204',
    fontWeight: '900',
  },
  body: {
    paddingBottom: 10,
  },
  sectionStack: {
    gap: 10,
  },
  introNote: {
    color: PALETTE.textMuted,
    fontSize: 12.5,
    lineHeight: 18,
  },
  blockCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 12,
    gap: 6,
  },
  blockTitle: {
    color: PALETTE.textPrimary,
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  note: {
    color: PALETTE.goldSoft,
    fontSize: 12.5,
    lineHeight: 18,
  },
  bulletLine: {
    color: PALETTE.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  highlightCard: {
    backgroundColor: 'rgba(229, 185, 78, 0.12)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.35)',
    padding: 12,
    gap: 4,
  },
  highlightTitle: {
    color: PALETTE.goldSoft,
    fontSize: 13.5,
    fontWeight: '800',
  },
  highlightBody: {
    color: PALETTE.goldSoft,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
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
  titleCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.045)',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.22)',
    padding: 11,
    gap: 5,
  },
  titleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  titleIcon: {
    fontSize: 16,
  },
  titleName: {
    color: PALETTE.goldSoft,
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
  },
  variationCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    padding: 11,
    gap: 5,
  },
  variationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  variationTitle: {
    color: PALETTE.textPrimary,
    fontSize: 13.5,
    fontWeight: '800',
    flex: 1,
  },
  statusChip: {
    backgroundColor: 'rgba(229, 185, 78, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.45)',
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  statusChipMuted: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  statusChipText: {
    color: PALETTE.goldSoft,
    fontSize: 11,
    fontWeight: '800',
  },
  statusChipTextMuted: {
    color: PALETTE.textMuted,
  },
  primaryBtn: {
    marginTop: 12,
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
