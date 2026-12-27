import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { getCardPoints, isTopTrump, isTrump } from '../game/rules';
import {
  Card,
  CardBackStyle,
  CardFaceStyle,
  Language,
  Rank,
  Suit,
  TopTrumpMode,
} from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';

// Append Unicode text-presentation selector (\uFE0E) so Android respects custom suit ink colors
// (critical for 4-color Modern deck blue ♦ / green ♣ and crisp classic red/black suits)
const SUIT_SYMBOL: Record<Suit, string> = {
  clubs: '♣\uFE0E',
  spades: '♠\uFE0E',
  hearts: '♥\uFE0E',
  diamonds: '♦\uFE0E',
};

type CourtRank = 'J' | 'Q' | 'K';

const COURT_ART: Record<CardFaceStyle, Record<CourtRank, number>> = {
  classic: {
    K: require('../../assets/cards/faces/classic_K.jpg'),
    Q: require('../../assets/cards/faces/classic_Q.jpg'),
    J: require('../../assets/cards/faces/classic_J.jpg'),
  },
  russian: {
    K: require('../../assets/cards/faces/russian_K.jpg'),
    Q: require('../../assets/cards/faces/russian_Q.jpg'),
    J: require('../../assets/cards/faces/russian_J.jpg'),
  },
  minimal: {
    K: require('../../assets/cards/faces/modern_K.jpg'),
    Q: require('../../assets/cards/faces/modern_Q.jpg'),
    J: require('../../assets/cards/faces/modern_J.jpg'),
  },
};

const BACK_ART: Record<CardBackStyle, number> = {
  crimson: require('../../assets/cards/backs/crimson.jpg'),
  navy: require('../../assets/cards/backs/navy.jpg'),
  emerald: require('../../assets/cards/backs/emerald.jpg'),
  obsidian: require('../../assets/cards/backs/obsidian.jpg'),
  tartan: require('../../assets/cards/backs/tartan.jpg'),
  moroccan: require('../../assets/cards/backs/moroccan.jpg'),
  argyle: require('../../assets/cards/backs/argyle.jpg'),
  gzhel: require('../../assets/cards/backs/gzhel.jpg'),
};

export const ALL_CARD_FACE_STYLES: CardFaceStyle[] = [
  'classic',
  'russian',
  'minimal',
];

export const ALL_CARD_BACK_STYLES: CardBackStyle[] = [
  'crimson',
  'navy',
  'emerald',
  'obsidian',
  'tartan',
  'moroccan',
  'argyle',
  'gzhel',
];

// Normalized (x, y, flip) pip positions inside the center pip box (0..1 coordinates)
type PipPos = [number, number, boolean];

const NUMBER_PIPS: Record<'6' | '7' | '8' | '9' | '10', PipPos[]> = {
  '6': [
    [0.24, 0.14, false],
    [0.76, 0.14, false],
    [0.24, 0.5, false],
    [0.76, 0.5, false],
    [0.24, 0.86, true],
    [0.76, 0.86, true],
  ],
  '7': [
    [0.24, 0.14, false],
    [0.76, 0.14, false],
    [0.5, 0.32, false],
    [0.24, 0.5, false],
    [0.76, 0.5, false],
    [0.24, 0.86, true],
    [0.76, 0.86, true],
  ],
  '8': [
    [0.24, 0.14, false],
    [0.76, 0.14, false],
    [0.5, 0.32, false],
    [0.24, 0.5, false],
    [0.76, 0.5, false],
    [0.5, 0.68, true],
    [0.24, 0.86, true],
    [0.76, 0.86, true],
  ],
  '9': [
    [0.24, 0.12, false],
    [0.76, 0.12, false],
    [0.24, 0.37, false],
    [0.76, 0.37, false],
    [0.5, 0.5, false],
    [0.24, 0.63, true],
    [0.76, 0.63, true],
    [0.24, 0.88, true],
    [0.76, 0.88, true],
  ],
  '10': [
    [0.24, 0.12, false],
    [0.76, 0.12, false],
    [0.5, 0.25, false],
    [0.24, 0.38, false],
    [0.76, 0.38, false],
    [0.24, 0.62, true],
    [0.76, 0.62, true],
    [0.5, 0.75, true],
    [0.24, 0.88, true],
    [0.76, 0.88, true],
  ],
};

function isCourtRank(rank: Rank): rank is CourtRank {
  return rank === 'J' || rank === 'Q' || rank === 'K';
}

function getInkColor(suit: Suit, faceStyle: CardFaceStyle): string {
  if (faceStyle === 'minimal') {
    // Crisp 4-color deck: Red ♥, Blue ♦, Emerald ♣, Charcoal ♠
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

function getPaperColor(faceStyle: CardFaceStyle, dimmed: boolean): string {
  if (dimmed) {
    return faceStyle === 'russian' ? '#C7C1B2' : '#C8CECA';
  }
  switch (faceStyle) {
    case 'russian':
      return '#FAF1DD';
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
    Math.round(width * (faceStyle === 'minimal' ? 0.13 : 0.11))
  );
  const rankFontSize = Math.max(
    10,
    Math.round(width * (faceStyle === 'minimal' ? 0.24 : 0.22))
  );
  const smallSuitSize = Math.max(9, Math.round(width * 0.18));
  const centerSuitSize = Math.max(18, Math.round(width * 0.44));

  const inkColor = getInkColor(card.suit, faceStyle);
  const paperColor = getPaperColor(faceStyle, dimmed);
  const borderColor = dimmed
    ? 'rgba(120, 138, 130, 0.55)'
    : topCard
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

  // Inner artwork box insets (leaves clean room for top-left & bottom-right indices)
  const artPadX = Math.max(6, Math.round(width * 0.15));
  const artPadY = Math.max(8, Math.round(height * 0.13));
  const artW = Math.max(18, width - artPadX * 2);
  const artH = Math.max(24, height - artPadY * 2);

  const renderCenterArtwork = () => {
    // 1. Court Cards (K, Q, J): real illustrated portrait / heraldic crest
    if (isCourtRank(card.rank)) {
      const portraitSrc = COURT_ART[faceStyle][card.rank];
      return (
        <View
          style={[
            styles.courtFrame,
            {
              top: artPadY,
              left: artPadX,
              width: artW,
              height: artH,
              borderColor:
                faceStyle === 'russian'
                  ? 'rgba(182, 138, 52, 0.7)'
                  : faceStyle === 'minimal'
                    ? 'rgba(20, 34, 62, 0.25)'
                    : 'rgba(155, 132, 92, 0.55)',
            },
          ]}
        >
          <Image
            source={portraitSrc}
            style={styles.courtImage}
            resizeMode="cover"
          />
          {/* Subtle corner suit pip inside court window */}
          <View style={styles.courtSuitPill}>
            <Text
              style={[
                styles.courtSuitGlyph,
                { fontSize: Math.max(8, Math.round(width * 0.15)), color: inkColor },
              ]}
            >
              {suitGlyph}
            </Text>
          </View>
        </View>
      );
    }

    // 2. Ace: Ornate medallion / bold centerpiece
    if (card.rank === 'A') {
      return (
        <View style={styles.center}>
          <View
            style={[
              styles.aceMedallion,
              faceStyle === 'russian' && styles.aceMedallionRussian,
              faceStyle === 'minimal' && {
                borderColor: inkColor,
                backgroundColor: 'rgba(255,255,255,0.9)',
                borderWidth: 2,
              },
              {
                width: Math.round(width * 0.58),
                height: Math.round(width * 0.58),
                borderRadius: Math.round(width * 0.29),
              },
            ]}
          >
            <Text
              style={[
                styles.centerGlyph,
                {
                  fontSize: Math.round(centerSuitSize * 1.1),
                  color: inkColor,
                  lineHeight: Math.round(centerSuitSize * 1.15),
                },
              ]}
            >
              {suitGlyph}
            </Text>
          </View>
        </View>
      );
    }

    // 3. Numbered Cards (6, 7, 8, 9, 10)
    // Minimal style: sleek modern bold single pip + subtle rank badge
    if (faceStyle === 'minimal' || width < 48) {
      return (
        <View style={styles.center}>
          <Text
            style={[
              styles.centerGlyph,
              {
                fontSize: Math.round(centerSuitSize * 0.96),
                color: inkColor,
                lineHeight: Math.round(centerSuitSize * 1.02),
              },
            ]}
          >
            {suitGlyph}
          </Text>
          {topCard && width >= 54 && (
            <Text
              style={[
                styles.kochergaLabel,
                { fontSize: Math.max(7, Math.round(width * 0.11)) },
              ]}
              numberOfLines={1}
            >
              {t.topTrumpName[topTrumpMode].toUpperCase()}
            </Text>
          )}
        </View>
      );
    }

    // Classic & Russian Atlas: Authentic symmetric multi-pip playing card layouts!
    const pips = NUMBER_PIPS[card.rank as '6' | '7' | '8' | '9' | '10'];
    const pipFontSize = Math.max(9, Math.round(width * 0.18));
    const pipBoxTop = Math.max(10, Math.round(height * 0.16));
    const pipBoxLeft = Math.max(10, Math.round(width * 0.2));
    const pipBoxW = Math.max(16, width - pipBoxLeft * 2);
    const pipBoxH = Math.max(24, height - pipBoxTop * 2);

    return (
      <View
        pointerEvents="none"
        style={[
          styles.pipField,
          {
            top: pipBoxTop,
            left: pipBoxLeft,
            width: pipBoxW,
            height: pipBoxH,
          },
        ]}
      >
        {pips.map(([nx, ny, flipped], idx) => (
          <Text
            key={idx}
            style={[
              styles.pipGlyph,
              {
                fontSize: pipFontSize,
                lineHeight: pipFontSize + 2,
                color: inkColor,
                left: nx * pipBoxW - pipFontSize * 0.48,
                top: ny * pipBoxH - pipFontSize * 0.52,
                transform: flipped ? [{ rotate: '180deg' }] : undefined,
              },
            ]}
          >
            {suitGlyph}
          </Text>
        ))}
        {topCard && width >= 54 && (
          <View style={styles.kochergaPipBanner}>
            <Text
              style={[
                styles.kochergaLabel,
                { fontSize: Math.max(6.5, Math.round(width * 0.105)) },
              ]}
              numberOfLines={1}
            >
              {t.topTrumpName[topTrumpMode].toUpperCase()}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const content = (
    <View
      style={[
        styles.card,
        {
          width,
          height,
          backgroundColor: paperColor,
          borderRadius: cornerRadius,
          borderColor,
          borderWidth: topCard || highlighted || playable ? 2 : trump ? 1.5 : 1,
          transform: [
            {
              translateY: selected ? -16 : playable ? -13 : dimmed ? 5 : 0,
            },
          ],
        },
        topCard && !dimmed && styles.kochergaGlow,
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
                : 'rgba(176, 145, 92, 0.42)',
            },
          ]}
        />
      )}

      {/* Subtle golden tint for trumps */}
      {trump && !dimmed && (
        <View
          pointerEvents="none"
          style={[
            styles.trumpTint,
            {
              borderRadius: cornerRadius - 1,
              backgroundColor: topCard
                ? 'rgba(229, 185, 78, 0.16)'
                : 'rgba(229, 185, 78, 0.07)',
            },
          ]}
        />
      )}

      {/* Center Artwork: Court Pictures (K/Q/J), Ornate Ace, or Symmetric Pip Grid */}
      {renderCenterArtwork()}

      {/* Top-left rank & suit */}
      <View style={styles.topCorner}>
        <Text
          style={[styles.rankText, { fontSize: rankFontSize, color: inkColor }]}
          numberOfLines={1}
        >
          {rankLabel}
        </Text>
        <Text
          style={[styles.suitSmall, { fontSize: smallSuitSize, color: inkColor }]}
        >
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
                : 'rgba(217, 177, 84, 0.28)',
            },
          ]}
        >
          <Text
            style={[
              styles.trumpBadgeText,
              {
                fontSize: Math.max(7.5, Math.round(width * 0.125)),
                color: topCard ? '#1E1505' : '#7D580E',
              },
            ]}
          >
            {topCard ? '★' : language === 'ru' ? 'К' : 'T'}
          </Text>
        </View>
      )}

      {/* Subtle point value hint in bottom-left */}
      {showPointHint && pts > 0 && !topCard && width >= 62 && (
        <Text
          style={[
            styles.ptsHint,
            { fontSize: Math.max(7.5, Math.round(width * 0.115)) },
          ]}
        >
          {pts}
        </Text>
      )}

      {/* Bottom-right mirrored corner */}
      <View style={styles.bottomCorner}>
        <Text
          style={[styles.suitSmall, { fontSize: smallSuitSize, color: inkColor }]}
        >
          {suitGlyph}
        </Text>
        <Text
          style={[styles.rankText, { fontSize: rankFontSize, color: inkColor }]}
          numberOfLines={1}
        >
          {rankLabel}
        </Text>
      </View>

      {/* Gentle readable shadow veil on dimmed non-playable cards (opaque card, zero X-ray overlap!) */}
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
  const radius = Math.max(4, Math.round(width * 0.12));
  const artSource = BACK_ART[backStyle] ?? BACK_ART.crimson;
  const pad = width >= 44 ? 3 : 1.5;

  return (
    <View
      style={[
        styles.cardBack,
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: '#F5EFE0',
          padding: pad,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.cardBackImageWrap,
          { borderRadius: Math.max(2, radius - pad) },
        ]}
      >
        <Image source={artSource} style={styles.cardBackImage} resizeMode="cover" />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.34,
    shadowRadius: 5,
    elevation: 5,
  },
  kochergaGlow: {
    shadowColor: PALETTE.gold,
    shadowOpacity: 0.55,
    shadowRadius: 8,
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
  courtFrame: {
    position: 'absolute',
    borderRadius: 4,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#F7F1E2',
  },
  courtImage: {
    width: '100%',
    height: '100%',
  },
  courtSuitPill: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(255, 253, 246, 0.88)',
    borderRadius: 4,
    paddingHorizontal: 2,
  },
  courtSuitGlyph: {
    fontWeight: '900',
  },
  aceMedallion: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(210, 170, 74, 0.65)',
    backgroundColor: 'rgba(229, 185, 78, 0.1)',
  },
  aceMedallionRussian: {
    borderWidth: 2,
    borderColor: '#C59A3A',
    backgroundColor: 'rgba(197, 154, 58, 0.14)',
  },
  pipField: {
    position: 'absolute',
  },
  pipGlyph: {
    position: 'absolute',
    fontWeight: '800',
  },
  kochergaPipBanner: {
    position: 'absolute',
    left: -4,
    right: -4,
    top: '42%',
    backgroundColor: 'rgba(250, 241, 221, 0.92)',
    borderRadius: 4,
    paddingVertical: 1,
    alignItems: 'center',
    borderWidth: 0.75,
    borderColor: PALETTE.gold,
  },
  topCorner: {
    position: 'absolute',
    top: 3,
    left: 4,
    alignItems: 'center',
    lineHeight: 14,
  },
  bottomCorner: {
    position: 'absolute',
    bottom: 3,
    right: 4,
    alignItems: 'center',
    transform: [{ rotate: '180deg' }],
  },
  rankText: {
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  suitSmall: {
    marginTop: -2,
  },
  trumpBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    borderRadius: 4,
    paddingHorizontal: 3.5,
    paddingVertical: 1,
  },
  trumpBadgeText: {
    fontWeight: '900',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerGlyph: {
    fontWeight: '700',
  },
  kochergaLabel: {
    color: '#7C570A',
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  ptsHint: {
    position: 'absolute',
    bottom: 4,
    left: 5,
    color: 'rgba(24, 30, 36, 0.42)',
    fontWeight: '700',
  },
  dimmedVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(18, 34, 26, 0.30)',
  },
  cardBack: {
    borderWidth: 0.75,
    borderColor: '#C5BBA4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.28,
    shadowRadius: 2,
    elevation: 2,
  },
  cardBackImageWrap: {
    flex: 1,
    overflow: 'hidden',
  },
  cardBackImage: {
    width: '100%',
    height: '100%',
  },
});
