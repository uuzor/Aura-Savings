import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState, useEffect } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/colors';
import { useGoals, type GoalType } from '@/context/GoalsContext';
import { useWallet } from '@/context/WalletContext';
import { useYoVaults } from '@/hooks/useYoVaults';

const C = Colors.dark;

const GOAL_EMOJIS = ['🎯', '💻', '🏠', '✈️', '💰', '🎓', '🚗', '💍', '🏋️', '📱', '🎸', '🌴', '🐶', '🎮', '📚'];
const LOCK_OPTIONS = [
  { days: 30, label: '30 Days', bonus: 0 },
  { days: 90, label: '90 Days', bonus: 0.5 },
  { days: 180, label: '180 Days', bonus: 1.0 },
  { days: 360, label: '1 Year', bonus: 2.0 },
];

function calcProjectedAmount(principal: number, apy: number, days: number) {
  const rate = apy / 100;
  return principal * Math.pow(1 + rate / 365, days);
}

export default function CreateGoalScreen() {
  const insets = useSafeAreaInsets();
  const { addGoal } = useGoals();
  const { isConnected } = useWallet();
  const params = useLocalSearchParams<{ vaultId?: string; vaultAddress?: string; apy?: string; assetSymbol?: string }>();
  const { data: vaults } = useYoVaults();
  const topPaddingWeb = Platform.OS === 'web' ? 67 : 0;

  const [step, setStep] = useState(0);
  const [goalType, setGoalType] = useState<GoalType>('safelock');
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🎯');
  const [targetAmount, setTargetAmount] = useState('');
  const [lockDays, setLockDays] = useState(90);
  const [selectedVaultId, setSelectedVaultId] = useState(params.vaultId || '');
  const [selectedVaultAddress, setSelectedVaultAddress] = useState(params.vaultAddress || '');
  const [currency, setCurrency] = useState<'USDC' | 'USDT'>('USDC');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (params.vaultId) setSelectedVaultId(params.vaultId);
    if (params.vaultAddress) setSelectedVaultAddress(params.vaultAddress);
  }, [params]);

  const selectedVault = vaults?.find((v) => v.id === selectedVaultId) ||
    (params.apy ? { apy: parseFloat(params.apy), apyFormatted: `${params.apy}%`, name: 'yoUSD', assetSymbol: params.assetSymbol || 'USDC' } : null);

  const baseApy = selectedVault?.apy ?? 7.5;
  const lockBonus = LOCK_OPTIONS.find((o) => o.days === lockDays)?.bonus ?? 0;
  const effectiveApy = baseApy + lockBonus;
  const principal = parseFloat(targetAmount) || 0;
  const projectedFinal = calcProjectedAmount(principal, effectiveApy, lockDays);
  const projectedYield = projectedFinal - principal;

  const endDate = new Date();
  endDate.setDate(endDate.getDate() + lockDays);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Please give your goal a name');
      return;
    }
    if (!targetAmount || parseFloat(targetAmount) <= 0) {
      Alert.alert('Amount required', 'Please enter a target amount');
      return;
    }
    if (!selectedVaultId && !params.vaultAddress) {
      Alert.alert('Vault required', 'Please select a vault for your savings');
      return;
    }

    setIsCreating(true);
    try {
      const id = await addGoal({
        name: name.trim(),
        type: goalType,
        targetAmount: parseFloat(targetAmount),
        currentAmount: 0,
        depositedShares: 0,
        currency,
        vaultId: selectedVaultId || params.vaultId || 'yoUSD',
        vaultAddress: selectedVaultAddress || params.vaultAddress || '',
        lockDays,
        endDate: endDate.toISOString(),
        emoji,
        projectedApy: effectiveApy,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace(`/goal/${id}`);
    } catch (err) {
      Alert.alert('Error', 'Failed to create goal');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { paddingTop: topPaddingWeb }]}
    >
      <LinearGradient colors={['#0d1524', '#080a0f']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.handle} />
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="x" size={22} color={C.textSecondary} />
          </Pressable>
          <Text style={styles.headerTitle}>New Goal</Text>
          <View style={{ width: 40 }} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 40,
          gap: 24,
          paddingTop: 16,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Goal Type */}
        <View style={styles.section}>
          <Text style={styles.label}>Goal Type</Text>
          <View style={styles.typeRow}>
            <TypeButton
              label="Safelock"
              icon="lock"
              description="Fixed term, locked yield"
              active={goalType === 'safelock'}
              onPress={() => setGoalType('safelock')}
            />
            <TypeButton
              label="Target"
              icon="target"
              description="Save towards a goal"
              active={goalType === 'target'}
              onPress={() => setGoalType('target')}
            />
          </View>
        </View>

        {/* Goal Name & Emoji */}
        <View style={styles.section}>
          <Text style={styles.label}>Goal Name</Text>
          <View style={styles.nameRow}>
            <Pressable
              onPress={() => {
                const idx = GOAL_EMOJIS.indexOf(emoji);
                setEmoji(GOAL_EMOJIS[(idx + 1) % GOAL_EMOJIS.length]);
              }}
              style={styles.emojiBtn}
            >
              <Text style={styles.emojiText}>{emoji}</Text>
            </Pressable>
            <TextInput
              style={styles.nameInput}
              placeholder="e.g. Emergency Fund"
              placeholderTextColor={C.textTertiary}
              value={name}
              onChangeText={setName}
              selectionColor={C.accent}
            />
          </View>
          {/* Emoji picker */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {GOAL_EMOJIS.map((e) => (
              <Pressable
                key={e}
                onPress={() => setEmoji(e)}
                style={[styles.emojiOption, emoji === e && styles.emojiOptionActive]}
              >
                <Text style={styles.emojiOptionText}>{e}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Target Amount */}
        <View style={styles.section}>
          <Text style={styles.label}>Target Amount</Text>
          <View style={styles.amountRow}>
            <View style={styles.currencyToggle}>
              {(['USDC', 'USDT'] as const).map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setCurrency(c)}
                  style={[styles.currencyBtn, currency === c && styles.currencyBtnActive]}
                >
                  <Text style={[styles.currencyText, currency === c && styles.currencyTextActive]}>{c}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.amountInput}
              placeholder="0.00"
              placeholderTextColor={C.textTertiary}
              value={targetAmount}
              onChangeText={setTargetAmount}
              keyboardType="decimal-pad"
              selectionColor={C.accent}
            />
          </View>
        </View>

        {/* Lock Duration */}
        {goalType === 'safelock' && (
          <View style={styles.section}>
            <Text style={styles.label}>Lock Period</Text>
            <View style={styles.lockGrid}>
              {LOCK_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.days}
                  onPress={() => setLockDays(opt.days)}
                  style={[styles.lockBtn, lockDays === opt.days && styles.lockBtnActive]}
                >
                  <Text style={[styles.lockDays, lockDays === opt.days && styles.lockDaysActive]}>
                    {opt.label}
                  </Text>
                  {opt.bonus > 0 && (
                    <Text style={styles.lockBonus}>+{opt.bonus}% bonus</Text>
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* Vault selection */}
        <View style={styles.section}>
          <Text style={styles.label}>YO Vault</Text>
          {vaults && vaults.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10 }}
            >
              {vaults.slice(0, 6).map((v) => (
                <Pressable
                  key={v.id}
                  onPress={() => {
                    setSelectedVaultId(v.id);
                    setSelectedVaultAddress(v.address);
                  }}
                  style={[styles.vaultChip, selectedVaultId === v.id && styles.vaultChipActive]}
                >
                  <Text style={[styles.vaultChipName, selectedVaultId === v.id && styles.vaultChipNameActive]}>
                    {v.symbol || v.name}
                  </Text>
                  <Text style={[styles.vaultChipApy, selectedVaultId === v.id && { color: C.accent }]}>
                    {v.apyFormatted}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.noVaultBox}>
              <Text style={styles.noVaultText}>Loading vaults from YO Protocol...</Text>
            </View>
          )}
        </View>

        {/* Projection */}
        {principal > 0 && (
          <View style={styles.projectionCard}>
            <LinearGradient
              colors={['#1a2540', '#0f1525']}
              style={styles.projectionGradient}
            >
              <Text style={styles.projectionTitle}>Projected at Maturity</Text>
              <View style={styles.projectionRow}>
                <View>
                  <Text style={styles.projectionLabel}>Principal</Text>
                  <Text style={styles.projectionVal}>${principal.toFixed(2)}</Text>
                </View>
                <View style={styles.projectionPlus}>
                  <Feather name="plus" size={16} color={C.textSecondary} />
                </View>
                <View>
                  <Text style={styles.projectionLabel}>Yield</Text>
                  <Text style={[styles.projectionVal, { color: C.success }]}>
                    +${projectedYield.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.projectionEquals}>
                  <Feather name="equals" size={16} color={C.textSecondary} />
                </View>
                <View>
                  <Text style={styles.projectionLabel}>Total</Text>
                  <Text style={[styles.projectionVal, { color: C.accent }]}>
                    ${projectedFinal.toFixed(2)}
                  </Text>
                </View>
              </View>
              <Text style={styles.projectionMeta}>
                {effectiveApy.toFixed(2)}% APY · {lockDays} days · Base Network
              </Text>
            </LinearGradient>
          </View>
        )}

        {/* Create Button */}
        <Pressable
          onPress={handleCreate}
          disabled={isCreating}
          style={({ pressed }) => [styles.createBtn, { opacity: pressed || isCreating ? 0.7 : 1 }]}
        >
          <LinearGradient
            colors={['#c5a752', '#a08835']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.createBtnGradient}
          >
            <Text style={styles.createBtnText}>
              {isCreating ? 'Creating...' : 'Create Goal'}
            </Text>
          </LinearGradient>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function TypeButton({ label, icon, description, active, onPress }: any) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.typeBtn, active && styles.typeBtnActive]}
    >
      <Feather name={icon} size={20} color={active ? C.accent : C.textSecondary} />
      <Text style={[styles.typeBtnLabel, active && { color: C.accent }]}>{label}</Text>
      <Text style={styles.typeBtnDesc}>{description}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: { paddingHorizontal: 20, gap: 16 },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: C.text,
  },
  section: { gap: 12 },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: C.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    gap: 6,
    alignItems: 'center',
  },
  typeBtnActive: {
    backgroundColor: C.accentGlow,
    borderColor: C.accent + '60',
  },
  typeBtnLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: C.textSecondary,
  },
  typeBtnDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: C.textTertiary,
    textAlign: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingLeft: 12,
    paddingRight: 16,
  },
  emojiBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiText: { fontSize: 26 },
  nameInput: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 16,
    color: C.text,
    paddingVertical: 14,
    paddingLeft: 8,
  },
  emojiOption: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiOptionActive: {
    borderColor: C.accent,
    backgroundColor: C.accentGlow,
  },
  emojiOptionText: { fontSize: 22 },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingLeft: 8,
    paddingRight: 16,
    overflow: 'hidden',
  },
  currencyToggle: {
    flexDirection: 'row',
    gap: 0,
    marginRight: 8,
    backgroundColor: C.backgroundSecondary,
    borderRadius: 10,
    padding: 3,
  },
  currencyBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  currencyBtnActive: { backgroundColor: C.accent },
  currencyText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: C.textSecondary,
  },
  currencyTextActive: { color: '#000' },
  amountInput: {
    flex: 1,
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    color: C.text,
    paddingVertical: 16,
  },
  lockGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  lockBtn: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    gap: 4,
  },
  lockBtnActive: {
    backgroundColor: C.accentGlow,
    borderColor: C.accent + '60',
  },
  lockDays: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: C.textSecondary,
  },
  lockDaysActive: { color: C.accent },
  lockBonus: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: C.success,
  },
  vaultChip: {
    backgroundColor: C.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    gap: 4,
    minWidth: 80,
  },
  vaultChipActive: {
    backgroundColor: C.accentGlow,
    borderColor: C.accent + '60',
  },
  vaultChipName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: C.textSecondary,
  },
  vaultChipNameActive: { color: C.accent },
  vaultChipApy: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: C.textSecondary,
  },
  noVaultBox: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  noVaultText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: C.textSecondary,
  },
  projectionCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
  },
  projectionGradient: { padding: 20, gap: 12 },
  projectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: C.textSecondary,
  },
  projectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  projectionLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  projectionVal: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: C.text,
  },
  projectionPlus: { paddingHorizontal: 4 },
  projectionEquals: { paddingHorizontal: 4 },
  projectionMeta: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  createBtn: { borderRadius: 16, overflow: 'hidden' },
  createBtnGradient: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  createBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    color: '#000',
  },
});
