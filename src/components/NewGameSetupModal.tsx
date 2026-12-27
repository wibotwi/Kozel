import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BLACK_TEAM_COLOR, RED_TEAM_COLOR } from '../game/teamDisplay';
import {
  AiDifficulty,
  AiSeat,
  GameSettings,
  TeamColor,
} from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';

interface NewGameSetupModalProps {
  visible: boolean;
  settings: GameSettings;
  onStart: (choice: {
    playerTeamColor: TeamColor;
    aiSeatDifficulties: Record<AiSeat, AiDifficulty>;
  }) => void;
  onClose: () => void;
}

const DIFFICULTIES: AiDifficulty[] = ['easy', 'medium', 'hard'];
const AI_SEATS: AiSeat[] = [2, 1, 3]; // Partner first, then Ivan (left), Olga (right)

export const NewGameSetupModal: React.FC<NewGameSetupModalProps> = ({
  visible,
  settings,
  onStart,
  onClose,
}) => {
  const [teamColor, setTeamColor] = useState<TeamColor>(settings.playerTeamColor);
  const [seatDiffs, setSeatDiffs] = useState<Record<AiSeat, AiDifficulty>>({
    ...settings.aiSeatDifficulties,
  });

  useEffect(() => {
    if (visible) {
      setTeamColor(settings.playerTeamColor);
      setSeatDiffs({ ...settings.aiSeatDifficulties });
    }
  }, [visible, settings.playerTeamColor, settings.aiSeatDifficulties]);

  const t = TRANSLATIONS[settings.language];

  const handleSetSeatDiff = (seat: AiSeat, diff: AiDifficulty) => {
    setSeatDiffs((prev) => ({ ...prev, [seat]: diff }));
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{t.setupTitle}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {/* Step 1: Choose Red or Black Team */}
            <Text style={styles.sectionTitle}>{t.setupChooseTeam}</Text>
            <View style={styles.teamGrid}>
              <Pressable
                onPress={() => setTeamColor('red')}
                style={[
                  styles.teamCard,
                  teamColor === 'red' && styles.teamCardActiveRed,
                ]}
              >
                <Text style={[styles.teamSuits, { color: '#FF6B73' }]}>♥ ♦</Text>
                <Text style={styles.teamName}>{t.setupTeamRed}</Text>
              </Pressable>

              <Pressable
                onPress={() => setTeamColor('black')}
                style={[
                  styles.teamCard,
                  teamColor === 'black' && styles.teamCardActiveBlack,
                ]}
              >
                <Text style={[styles.teamSuits, { color: '#DDE6EE' }]}>♠ ♣</Text>
                <Text style={styles.teamName}>{t.setupTeamBlack}</Text>
              </Pressable>
            </View>

            {/* Step 2: Individual AI difficulty for each of the 3 AI players */}
            <Text style={styles.sectionTitle}>{t.setupAiLevels}</Text>
            <View style={styles.botsList}>
              {AI_SEATS.map((seat) => {
                const isPartner = seat === 2;
                const dotColor = isPartner
                  ? teamColor === 'red'
                    ? RED_TEAM_COLOR
                    : BLACK_TEAM_COLOR
                  : teamColor === 'red'
                    ? BLACK_TEAM_COLOR
                    : RED_TEAM_COLOR;

                return (
                  <View key={seat} style={styles.botRow}>
                    <View style={styles.botInfo}>
                      <View style={styles.botNameRow}>
                        <View style={[styles.dot, { backgroundColor: dotColor }]} />
                        <Text style={styles.botName}>{t.seatNames[seat]}</Text>
                        <Text style={styles.botRole}>
                          · {isPartner ? t.setupPartnerHint : t.setupOpponentHint}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.segmented}>
                      {DIFFICULTIES.map((diff) => {
                        const active = seatDiffs[seat] === diff;
                        return (
                          <Pressable
                            key={diff}
                            onPress={() => handleSetSeatDiff(seat, diff)}
                            style={[
                              styles.segBtn,
                              active && styles.segBtnActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.segText,
                                active && styles.segTextActive,
                              ]}
                            >
                              {t.aiDifficultyLabels[diff]}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>{t.close}</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                onStart({
                  playerTeamColor: teamColor,
                  aiSeatDifficulties: seatDiffs,
                })
              }
              style={styles.startBtn}
            >
              <Text style={styles.startText}>{t.setupStartBtn}</Text>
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
    padding: 16,
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    backgroundColor: PALETTE.surfacePanel,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(229, 185, 78, 0.4)',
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
    fontSize: 21,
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
    paddingBottom: 6,
  },
  sectionTitle: {
    color: PALETTE.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginTop: 10,
    marginBottom: 8,
  },
  teamGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  teamCard: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderWidth: 1.5,
    borderColor: PALETTE.surfaceBorder,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 4,
  },
  teamCardActiveRed: {
    borderColor: RED_TEAM_COLOR,
    backgroundColor: 'rgba(217, 67, 79, 0.2)',
  },
  teamCardActiveBlack: {
    borderColor: '#A9BAC9',
    backgroundColor: 'rgba(125, 141, 156, 0.24)',
  },
  teamSuits: {
    fontSize: 24,
    fontWeight: '900',
  },
  teamName: {
    color: PALETTE.textPrimary,
    fontSize: 14.5,
    fontWeight: '800',
  },
  botsList: {
    gap: 10,
  },
  botRow: {
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    padding: 10,
    gap: 8,
  },
  botInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  botNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  botName: {
    color: PALETTE.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  botRole: {
    color: PALETTE.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: PALETTE.gold,
  },
  segText: {
    color: PALETTE.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  segTextActive: {
    color: '#191204',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: PALETTE.surfaceBorder,
  },
  cancelText: {
    color: PALETTE.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  startBtn: {
    flex: 1.4,
    backgroundColor: PALETTE.gold,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  startText: {
    color: '#191204',
    fontSize: 15,
    fontWeight: '800',
  },
});
