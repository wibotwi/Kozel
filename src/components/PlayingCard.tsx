import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { getCardPoints, isKocherga, isTrump } from '../game/rules';
import { Card, Language, Suit } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';

const SUIT_SYMBOL: Record<Suit, string> = {
  clubs: '♣',
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
};

function isRedSuit(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

interface PlayingCardProps {
  card: Card;
  trumpSuit: Suit;
  language: Language;
  width: number;
  height: number;
  playable?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  highlighted?: boolean;
  showPointHint?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  trumpSuit,
  language,
  width,
  height,
  playable = false,
  dimmed = false,
  selected = false,
  highlighted = false,
  showPointHint = false,
  onPress,
  style,
}) => {
  const t = TRANSLATIONS[language];
  const red = isRedSuit(card.suit);
  const trump = isTrump(card, trumpSuit);
  const kocherga = isKocherga(card);
  const rankLabel = t.rankShort[card.rank];
  const suitGlyph = SUIT_SYMBOL[card.suit];
  const pts = getCardPoints(card);

  const cornerRadius = Math.max(7, Math.round(width * 0.12));
  const rankFontSize = Math.max(12, Math.round(width * 0.24));
  const smallSuitSize = Math.max(11, Math.round(width * 0.21));
  const centerSuitSize = Math.max(22, Math.round(width * 0.48));

  const inkColor = red ? PALETTE.cardRed : PALETTE.cardBlack;
  const borderColor = kocherga
    ? PALETTE.gold
    : highlighted
      ? PALETTE.goldSoft
      : trump
        ? '#D9B154'
        : PALETTE.cardBorder;

  const content = (
    <View
      style={[
        styles.card,
        {
          width,
          height,
          borderRadius: cornerRadius,
          borderColor,
          borderWidth: kocherga || highlighted ? 2 : trump ? 1.5 : 1,
          opacity: dimmed ? 0.52 : 1,
          transform: [
            { translateY: selected ? -12 : playable ? -4 : 0 },
          ],
        },
        kocherga && styles.kochergaGlow,
        style,
      ]}
    >
      {/* Subtle golden tint band for trumps */}
      {trump && (
        <View
          pointerEvents="none"
          style={[
            styles.trumpTint,
            {
              borderRadius: cornerRadius - 1,
              backgroundColor: kocherga
                ? 'rgba(229, 185, 78, 0.14)'
                : 'rgba(229, 185, 78, 0.06)',
            },
          ]}
        />
      )}

      {/* Top-left rank & suit */}
      <View style={styles.topCorner}>
        <Text style={[styles.rankText, { fontSize: rankFontSize, color: inkColor }]}>
          {rankLabel}
        </Text>
        <Text style={[styles.suitSmall, { fontSize: smallSuitSize, color: inkColor }]}>
          {suitGlyph}
        </Text>
      </View>

      {/* Trump indicator in top-right */}
      {trump && (
        <View
          style={[
            styles.trumpBadge,
            { backgroundColor: kocherga ? PALETTE.gold : 'rgba(217, 177, 84, 0.22)' },
          ]}
        >
          <Text
            style={[
              styles.trumpBadgeText,
              {
                fontSize: Math.max(8, Math.round(width * 0.13)),
                color: kocherga ? '#1E1505' : '#8A6314',
              },
            ]}
          >
            {kocherga ? '★' : language === 'ru' ? 'К' : 'T'}
          </Text>
        </View>
      )}

      {/* Center emblem */}
      <View style={styles.center}>
        <Text
          style={[
            styles.centerGlyph,
            {
              fontSize: centerSuitSize,
              color: inkColor,
              lineHeight: centerSuitSize + 4,
            },
          ]}
        >
          {suitGlyph}
        </Text>
        {kocherga && width >= 60 && (
          <Text
            style={[
              styles.kochergaLabel,
              { fontSize: Math.max(7, Math.round(width * 0.115)) },
            ]}
            numberOfLines={1}
          >
            {t.kocherga.toUpperCase()}
          </Text>
        )}
        {showPointHint && pts > 0 && !kocherga && width >= 64 && (
          <Text style={[styles.ptsHint, { fontSize: Math.max(8, Math.round(width * 0.12)) }]}>
            {pts}
          </Text>
        )}
      </View>

      {/* Bottom-right mirrored corner */}
      <View style={styles.bottomCorner}>
        <Text style={[styles.suitSmall, { fontSize: smallSuitSize, color: inkColor }]}>
          {suitGlyph}
        </Text>
        <Text style={[styles.rankText, { fontSize: rankFontSize, color: inkColor }]}>
          {rankLabel}
        </Text>
      </View>
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={!playable}
      accessibilityRole="button"
      accessibilityLabel={`${rankLabel} ${t.suitNames[card.suit]}`}
      style={({ pressed }) => [
        pressed && playable ? { transform: [{ scale: 0.96 }] } : null,
      ]}
    >
      {content}
    </Pressable>
  );
};

interface CardBackProps {
  width: number;
  height: number;
  style?: ViewStyle;
}

export const CardBack: React.FC<CardBackProps> = ({ width, height, style }) => {
  const radius = Math.max(4, Math.round(width * 0.14));
  return (
    <View
      style={[
        styles.cardBack,
        {
          width,
          height,
          borderRadius: radius,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.cardBackInner,
          { borderRadius: Math.max(2, radius - 2) },
        ]}
      >
        <View style={styles.cardBackDiamond} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: PALETTE.cardPaper,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.34,
    shadowRadius: 4.5,
    elevation: 5,
    overflow: 'hidden',
  },
  kochergaGlow: {
    shadowColor: PALETTE.gold,
    shadowOpacity: 0.55,
    shadowRadius: 7,
    elevation: 8,
  },
  trumpTint: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  topCorner: {
    position: 'absolute',
    top: 3,
    left: 4,
    alignItems: 'center',
    zIndex: 2,
  },
  bottomCorner: {
    position: 'absolute',
    bottom: 3,
    right: 4,
    alignItems: 'center',
    transform: [{ rotate: '180deg' }],
    zIndex: 2,
  },
  rankText: {
    fontWeight: '800',
    letterSpacing: -0.5,
    lineHeight: undefined,
  },
  suitSmall: {
    marginTop: -3,
  },
  trumpBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    zIndex: 2,
  },
  trumpBadgeText: {
    fontWeight: '800',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerGlyph: {
    textAlign: 'center',
  },
  kochergaLabel: {
    marginTop: 1,
    fontWeight: '800',
    color: '#8B6210',
    letterSpacing: 0.4,
  },
  ptsHint: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    color: 'rgba(24, 30, 36, 0.35)',
    fontWeight: '700',
  },
  cardBack: {
    backgroundColor: '#F5EFE0',
    padding: 2,
    borderWidth: 0.75,
    borderColor: '#C5BBA4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.28,
    shadowRadius: 2,
    elevation: 2,
  },
  cardBackInner: {
    flex: 1,
    backgroundColor: '#7C1D2A',
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 78, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBackDiamond: {
    width: '44%',
    height: '32%',
    borderWidth: 1,
    borderColor: 'rgba(246, 223, 152, 0.75)',
    transform: [{ rotate: '45deg' }],
  },
});
