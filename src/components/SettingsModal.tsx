import React from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AiSpeed, GameSettings, Language } from '../game/types';
import { TRANSLATIONS } from '../i18n/translations';
import { PALETTE } from '../theme/layout';

interface SettingsModalProps {
  visible: boolean;
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onNewMatch: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  settings,
  onUpdate,
  onNewMatch,
  onClose,
}) => {
  const t = TRANSLATIONS[settings.language];

  const speeds: { key: AiSpeed; label: string }[] = [
    { key: 'fast', label: t.speedFast },
    { key: 'normal', label: t.speedNormal },
    { key: 'relaxed', label: t.speedRelaxed },
  ];

  const languages: { key: Language; label: string }[] = [
    { key: 'ru', label: 'Русский' },
    { key: 'en', label: 'English' },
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

          {/* Language */}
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

          {/* AI Speed */}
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

          {/* ♣7 catches ♣Q */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>{t.settingQueenCatch}</Text>
              <Text style={styles.toggleDesc}>{t.settingQueenCatchDesc}</Text>
            </View>
            <Switch
              value={settings.catchQueenOfClubsRule}
              onValueChange={(value) => onUpdate({ catchQueenOfClubsRule: value })}
              trackColor={{ false: '#234237', true: PALETTE.gold }}
              thumbColor={PALETTE.cardPaper}
            />
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={() => {
                onNewMatch();
                onClose();
              }}
              style={styles.dangerBtn}
            >
              <Text style={styles.dangerBtnText}>{t.newMatch}</Text>
            </Pressable>
            <Pressable onPress={onClose} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>{t.close}</Text>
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
    backgroundColor: 'rgba(2, 12, 8, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  sheet: {
    width: '100%',
    maxWidth: 440,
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
    marginBottom: 14,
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
  label: {
    color: PALETTE.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 6,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderRadius: 12,
    padding: 4,
    gap: 4,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: PALETTE.gold,
  },
  segmentText: {
    color: PALETTE.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#191204',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PALETTE.surfaceBorder,
    marginVertical: 8,
  },
  toggleCopy: {
    flex: 1,
  },
  toggleTitle: {
    color: PALETTE.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  toggleDesc: {
    color: PALETTE.textMuted,
    fontSize: 12,
    marginTop: 3,
    lineHeight: 16,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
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
});
