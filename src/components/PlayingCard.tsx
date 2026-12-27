import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { getCardPoints, isTopTrump, isTrump } from '../game/rules';
import {
  Card,
  CardBackStyle,
  CardFaceStyle,
  Language,
  Suit,
  TopTrumpMode,
} from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';

const SUIT_SYMBOL: Record<Suit, string> = {
  clubs: '♣',
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
};

function getInkColor(suit: Suit, faceStyle: CardFaceStyle): string {
  if (faceStyle === 'minimal') {
    // 4-color high-contrast deck for effortless suit scanning
    switch (suit) {
      case 'hearts':
        return '#D62839';
      case 'diamonds':
        return '#1A65D6';
      case 'clubs':
        return '#157A4B';
      case 'spades':
        return '#131820';
    }
  }
  if (faceStyle === 'russian') {
    return suit === 'hearts' || suit === 'diamonds' ? '#A81D2B' : '#1E1A18';
  }
  return suit === 'hearts' || suit === 'diamonds'
    ? PALETTE.cardRed
    : PALETTE.cardBlack;
}

function getPaperColor(faceStyle: CardFaceStyle): string {
  switch (faceStyle) {
    case 'russian':
      return '#F9F1DF';
    case 'minimal':
      return '#FFFFFF';
    default:
      return PALETTE.cardPaper;
  }
}

interface PlayingCardProps {
  card: Card;
  trumpSuit: Suit;
  topTrumpMode?: TopTrumpMode;
  language: Language;
  faceStyle?: CardFaceStyle;
  width: number;
  height: number;
  playable?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  highlighted?: boolean;
  showPointHint?: boolean;
  hideTrumpBadges?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  trumpSuit,
  topTrumpMode = 'seven',
  language,
  faceStyle = 'classic',
  width,
  height,
  playable = false,
  dimmed = false,
  selected = false,
  highlighted = false,
  showPointHint = false,
  hideTrumpBadges = false,
  onPress,
  style,
}) => {
  const t = TRANSLATIONS[language];
  const trump = !hideTrumpBadges && isTrump(card, trumpSuit, topTrumpMode);
  const topCard = isTopTrump(card, topTrumpMode);
  const rankLabel = t.rankShort[card.rank];
  const suitGlyph = SUIT_SYMBOL[card.suit];
  const pts = getCardPoints(card);

  const cornerRadius = Math.max(
    6,
    Math.round(width * (faceStyle === 'minimal' ? 0.14 : 0.12))
  );
  const rankFontSize = Math.max(
    11,
    Math.round(width * (faceStyle === 'minimal' ? 0.26 : 0.24))
  );
  const smallSuitSize = Math.max(10, Math.round(width * 0.21));
  const centerSuitSize = Math.max(20, Math.round(width * 0.46));

  const inkColor = getInkColor(card.suit, faceStyle);
  const paperColor = getPaperColor(faceStyle);
  const borderColor = topCard
    ? PALETTE.gold
    : highlighted
      ? PALETTE.goldSoft
      : playable
        ? '#F6DF98'
        : trump
          ? '#D9B154'
          : faceStyle === 'russian'
            ? '#CBB993'
            : PALETTE.cardBorder;

  const content = (
    <View
      style={[
        styles.card,
        {
          width,
          height,
          backgroundColor: paperColor,
          borderRadius: cornerRadius,
          borderColor: dimmed ? 'rgba(130, 145, 138, 0.45)' : borderColor,
          borderWidth: topCard || highlighted || playable ? 2 : trump ? 1.5 : 1,
          transform: [
            {
              translateY: selected ? -16 : playable ? -12 : dimmed ? 5 : 0,
            },
          ],
        },
        topCard && styles.kochergaGlow,
        style,
      ]}
    >
      {/* Russian Atlas gilded inner ornament frame */}
      {faceStyle === 'russian' && (
        <View
          pointerEvents="none"
          style={[
            styles.atlasFrame,
            {
              borderRadius: Math.max(4, cornerRadius - 3),
              borderColor: topCard
                ? 'rgba(210, 158, 42, 0.55)'
                : 'rgba(176, 145, 92, 0.4)',
            },
          ]}
        />
      )}

      {/* Subtle golden tint for trumps */}
      {trump && (
        <View
          pointerEvents="none"
          style={[
            styles.trumpTint,
            {
              borderRadius: cornerRadius - 1,
              backgroundColor: topCard
                ? 'rgba(229, 185, 78, 0.15)'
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

      {/* Trump badge in top-right */}
      {(trump || topCard) && (
        <View
          style={[
            styles.trumpBadge,
            {
              backgroundColor: topCard
                ? PALETTE.gold
                : 'rgba(217, 177, 84, 0.22)',
            },
          ]}
        >
          <Text
            style={[
              styles.trumpBadgeText,
              {
                fontSize: Math.max(8, Math.round(width * 0.13)),
                color: topCard ? '#1E1505' : '#8A6314',
              },
            ]}
          >
            {topCard ? '★' : language === 'ru' ? 'К' : 'T'}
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
        {topCard && width >= 58 && (
          <Text
            style={[
              styles.kochergaLabel,
              { fontSize: Math.max(7, Math.round(width * 0.115)) },
            ]}
            numberOfLines={1}
          >
            {t.topTrumpName[topTrumpMode].toUpperCase()}
          </Text>
        )}
        {showPointHint && pts > 0 && !topCard && width >= 62 && (
          <Text
            style={[
              styles.ptsHint,
              { fontSize: Math.max(8, Math.round(width * 0.12)) },
            ]}
          >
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

      {/* Solid-card shadow veil for unplayable cards (avoids X-ray transparency bleed-through) */}
      {dimmed && (
        <View
          pointerEvents="none"
          style={[
            styles.dimmedVeil,
            { borderRadius: Math.max(4, cornerRadius - 1) },
          ]}
        />
      )}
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

const CARD_BACK_THEMES: Record<
  CardBackStyle,
  { outer: string; inner: string; accent: string; ornament: string }
> = {
  crimson: {
    outer: '#F5EFE0',
    inner: '#7C1D2A',
    accent: 'rgba(229, 185, 78, 0.65)',
    ornament: 'rgba(246, 223, 152, 0.8)',
  },
  navy: {
    outer: '#EEF3F9',
    inner: '#183260',
    accent: 'rgba(174, 206, 245, 0.65)',
    ornament: 'rgba(224, 238, 255, 0.82)',
  },
  emerald: {
    outer: '#F4F1E4',
    inner: '#0F4D37',
    accent: 'rgba(229, 185, 78, 0.65)',
    ornament: 'rgba(246, 223, 152, 0.78)',
  },
  obsidian: {
    outer: '#E4DFD3',
    inner: '#1B1F27',
    accent: 'rgba(229, 185, 78, 0.75)',
    ornament: '#E5B94E',
  },
};

interface CardBackProps {
  width: number;
  height: number;
  backStyle?: CardBackStyle;
  style?: ViewStyle;
}

export const CardBack: React.FC<CardBackProps> = ({
  width,
  height,
  backStyle = 'crimson',
  style,
}) => {
  const radius = Math.max(4, Math.round(width * 0.14));
  const theme = CARD_BACK_THEMES[backStyle];

  return (
    <View
      style={[
        styles.cardBack,
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: theme.outer,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.cardBackInner,
          {
            borderRadius: Math.max(2, radius - 2),
            backgroundColor: theme.inner,
            borderColor: theme.accent,
          },
        ]}
      >
        <View
          style={[
            styles.cardBackDiamond,
            {
              borderColor: theme.ornament,
              borderRadius: backStyle === 'navy' ? 99 : 2,
            },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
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
  atlasFrame: {
    position: 'absolute',
    top: 3,
    right: 3,
    bottom: 3,
    left: 3,
    borderWidth: 1,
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBackDiamond: {
    width: '44%',
    height: '32%',
    borderWidth: 1.2,
    transform: [{ rotate: '45deg' }],
  },
  dimmedVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(10, 26, 19, 0.56)',
  },
});
