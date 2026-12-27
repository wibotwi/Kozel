import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

export interface TableLayout {
  width: number;
  height: number;
  isLandscape: boolean;
  isTablet: boolean;
  isCompactPhone: boolean;
  /** Width/height of cards in the player's interactive hand */
  handCardWidth: number;
  handCardHeight: number;
  /** Negative horizontal overlap between adjacent cards in player hand */
  handOverlap: number;
  /** Width/height of played cards in the center trick area */
  trickCardWidth: number;
  trickCardHeight: number;
  /** Mini card back dimensions for opponents & partner */
  miniCardWidth: number;
  miniCardHeight: number;
  /** Maximum container width for clean tablet/desktop centering */
  tableMaxWidth: number;
  /** Font scaling factor for consistent readability on small Android 11 phones & big tablets */
  scale: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes responsive card and table geometry for:
 * - Compact Android phones (e.g., 360x640 Android 11 devices)
 * - Modern phones (390x844, 412x915)
 * - Portrait & landscape tablets (768x1024, 1024x768, 1280x800)
 */
export function useTableLayout(): TableLayout {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const minDim = Math.min(width, height);
    const isLandscape = width > height;
    const isTablet = minDim >= 600;
    const isCompactPhone = minDim < 380 || height < 680;

    const tableMaxWidth = isTablet ? Math.min(width, 1080) : width;
    const usableWidth = tableMaxWidth - (isTablet ? 48 : 20);

    // Base hand card size scales smoothly with both width and height
    const rawHandWidth = isTablet
      ? clamp(usableWidth * 0.12, 84, 120)
      : isLandscape
        ? clamp(height * 0.145, 48, 68)
        : clamp(usableWidth * 0.195, 62, 86);

    const handCardWidth = Math.round(rawHandWidth);
    const handCardHeight = Math.round(handCardWidth * 1.42);

    // Ensure 8 cards always fit cleanly inside usableWidth with comfortable touch targets
    const maxHandSpan = usableWidth - 12;
    const idealStep = Math.floor((maxHandSpan - handCardWidth) / 7);
    const handStep = clamp(
      idealStep,
      Math.round(handCardWidth * 0.44),
      Math.round(handCardWidth * 0.92)
    );
    const handOverlap = handStep - handCardWidth; // negative or small gap

    const trickCardWidth = Math.round(
      isTablet
        ? clamp(handCardWidth * 0.88, 74, 108)
        : isLandscape
          ? clamp(height * 0.135, 44, 62)
          : clamp(handCardWidth * 0.86, 54, 76)
    );
    const trickCardHeight = Math.round(trickCardWidth * 1.42);

    const miniCardWidth = Math.round(
      isTablet ? 26 : isLandscape ? 14 : isCompactPhone ? 16 : 20
    );
    const miniCardHeight = Math.round(miniCardWidth * 1.42);

    const scale = isTablet ? 1.18 : isCompactPhone ? 0.92 : 1;

    return {
      width,
      height,
      isLandscape,
      isTablet,
      isCompactPhone,
      handCardWidth,
      handCardHeight,
      handOverlap,
      trickCardWidth,
      trickCardHeight,
      miniCardWidth,
      miniCardHeight,
      tableMaxWidth,
      scale,
    };
  }, [width, height]);
}

export const PALETTE = {
  feltDeep: '#072A1E',
  feltMid: '#0D4331',
  feltLight: '#135942',
  feltRing: '#1E6F52',
  gold: '#E5B94E',
  goldSoft: '#F6DF98',
  goldDim: 'rgba(229, 185, 78, 0.24)',
  surfaceDark: 'rgba(5, 22, 16, 0.78)',
  surfacePanel: '#0C281E',
  surfaceBorder: 'rgba(255, 255, 255, 0.12)',
  textPrimary: '#F7FAF8',
  textSecondary: '#B9D1C6',
  textMuted: '#83A395',
  cardPaper: '#FCFBF7',
  cardBorder: '#D8D2C5',
  cardRed: '#C82832',
  cardBlack: '#181E24',
  teamABadge: '#D9434F',
  teamBBadge: '#7D8D9C',
  danger: '#E04848',
};
