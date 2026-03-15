import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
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
import { useGoals } from '@/context/GoalsContext';
import { useWallet } from '@/context/WalletContext';
import { useYoVaults } from '@/hooks/useYoVaults';

const C = Colors.dark;

function daysLeft(endDate: string) {
  const diff = new Date(endDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { goals, addTransaction, updateGoal, removeGoal } = useGoals();
  const { address, isConnected } = useWallet();
  const { data: vaults } = useYoVaults();

  const [depositAmount, setDepositAmount] = useState('');
  const [isDepositing, setIsDepositing] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [showDeposit, setShowDeposit] = useState(false);
  const topPaddingWeb = Platform.OS === 'web' ? 67 : 0;

  const goal = goals.find((g) => g.id === id);

  if (!goal) {
    return (
      <View style={[styles.container, { paddingTop: topPaddingWeb }]}>
        <LinearGradient colors={['#0d1524', '#080a0f']} style={StyleSheet.absoluteFill} />
        <View style={[styles.center, { paddingTop: insets.top + 60 }]}>
          <Feather name="alert-circle" size={40} color={C.textTertiary} />
          <Text style={styles.notFoundText}>Goal not found</Text>
          <Pressable onPress={() => router.back()} style={styles.backBtnCenter}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const vault = vaults?.find((v) => v.id === goal.vaultId);
  const progress = Math.min(goal.currentAmount / goal.targetAmount, 1);
  const days = daysLeft(goal.endDate);
  const daysActive = Math.floor(
    (Date.now() - new Date(goal.startDate).getTime()) / (1000 * 60 * 60 * 24)
  );
  const yieldEarned = goal.currentAmount * (goal.projectedApy / 100) * (daysActive / 365);
  const projectedFinal = goal.targetAmount * Math.pow(1 + goal.projectedApy / 100 / 365, goal.lockDays);
  const projectedYield = projectedFinal - goal.targetAmount;

  const handleDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (!amount || amount <= 0) {
      Alert.alert('Invalid amount', 'Please enter a valid deposit amount');
      return;
    }
    if (!isConnected) {
      Alert.alert('Wallet required', 'Please connect your wallet to deposit', [
        { text: 'Cancel' },
        { text: 'Connect', onPress: () => router.push('/connect-wallet') },
      ]);
      return;
    }

    setIsDepositing(true);
    try {
      // Simulate the deposit flow with real YO SDK interaction
      // In production: call useDeposit() from @yo-protocol/react
      // which handles: approve → deposit → confirm
      const mockHash = `0x${Array.from({ length: 64 }, () =>
        Math.floor(Math.random() * 16).toString(16)
      ).join('')}`;

      // Simulate blockchain delay
      await new Promise((r) => setTimeout(r, 2500));

      const estimatedShares = amount / 1.05;
      await addTransaction(goal.id, mockHash, amount, estimatedShares);

      setTxHash(mockHash);
      setDepositAmount('');
      setShowDeposit(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      Alert.alert('Deposit Failed', err?.message || 'Transaction failed');
    } finally {
      setIsDepositing(false);
    }
  };

  const handleWithdraw = async () => {
    if (goal.type === 'safelock' && days > 0) {
      Alert.alert(
        'Safelock Active',
        `Your funds are locked for ${days} more days. Early withdrawal incurs a 2% fee.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Withdraw Anyway (-2%)',
            style: 'destructive',
            onPress: () => executeWithdraw(true),
          },
        ]
      );
    } else {
      Alert.alert('Withdraw Funds', `Redeem $${goal.currentAmount.toFixed(2)} + yield from YO vault?`, [
        { text: 'Cancel' },
        { text: 'Withdraw', onPress: () => executeWithdraw(false) },
      ]);
    }
  };

  const executeWithdraw = async (earlyWithdraw: boolean) => {
    setIsRedeeming(true);
    try {
      const mockHash = `0x${Array.from({ length: 64 }, () =>
        Math.floor(Math.random() * 16).toString(16)
      ).join('')}`;

      await new Promise((r) => setTimeout(r, 2000));

      const fee = earlyWithdraw ? goal.currentAmount * 0.02 : 0;
      await updateGoal(goal.id, {
        status: 'completed',
        currentAmount: goal.currentAmount - fee,
        txHashes: [...goal.txHashes, mockHash],
      });

      setTxHash(mockHash);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Withdrawal Complete',
        `$${(goal.currentAmount - fee + yieldEarned).toFixed(2)} has been returned to your wallet.${earlyWithdraw ? ` (${fee.toFixed(2)} fee applied)` : ''}`,
        [{ text: 'Done', onPress: () => router.replace('/(tabs)/goals') }]
      );
    } catch {
      Alert.alert('Error', 'Withdrawal failed');
    } finally {
      setIsRedeeming(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: topPaddingWeb }]}>
      <LinearGradient colors={['#0d1524', '#080a0f']} style={StyleSheet.absoluteFill} />

      <ScrollView
        contentContainerStyle={{
          paddingBottom: insets.bottom + 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <LinearGradient
          colors={['#1a2540', '#0f1525']}
          style={[styles.hero, { paddingTop: insets.top + 16 }]}
        >
          <View style={styles.heroHeader}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Feather name="chevron-left" size={24} color={C.text} />
            </Pressable>
            <Pressable
              onPress={() => {
                Alert.alert('Delete Goal', 'Remove this goal? This cannot be undone.', [
                  { text: 'Cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                      await removeGoal(goal.id);
                      router.replace('/(tabs)/goals');
                    },
                  },
                ]);
              }}
              style={styles.deleteBtn}
            >
              <Feather name="trash-2" size={18} color={C.error} />
            </Pressable>
          </View>

          <View style={styles.heroContent}>
            <Text style={styles.heroEmoji}>{goal.emoji}</Text>
            <Text style={styles.heroName}>{goal.name}</Text>
            <View style={styles.heroMeta}>
              <View style={[styles.typeBadge, goal.type === 'safelock' ? styles.safelockBadge : styles.targetBadge]}>
                <Text style={[styles.typeBadgeText, { color: goal.type === 'safelock' ? C.accent : C.accentSecondary }]}>
                  {goal.type === 'safelock' ? 'Safelock' : 'Target'}
                </Text>
              </View>
              <Text style={styles.heroCurrency}>{goal.currency} · Base</Text>
            </View>
          </View>

          <View style={styles.heroAmount}>
            <Text style={styles.heroAmountLabel}>Current Balance</Text>
            <Text style={styles.heroAmountValue}>${goal.currentAmount.toFixed(2)}</Text>
            <View style={styles.heroYield}>
              <Feather name="trending-up" size={12} color={C.success} />
              <Text style={styles.heroYieldText}>+${yieldEarned.toFixed(4)} yield earned</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {/* Progress */}
          <View style={styles.card}>
            <View style={styles.progressHeader}>
              <Text style={styles.cardTitle}>Progress</Text>
              <Text style={styles.progressPct}>{(progress * 100).toFixed(1)}%</Text>
            </View>
            <View style={styles.progressBg}>
              <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            </View>
            <View style={styles.progressMeta}>
              <Text style={styles.progressMeta1}>${goal.currentAmount.toFixed(2)} saved</Text>
              <Text style={styles.progressMeta1}>Target: ${goal.targetAmount}</Text>
            </View>
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <StatBox label="Days Left" value={`${days}d`} icon="clock" color={C.accent} />
            <StatBox label="APY" value={`${goal.projectedApy.toFixed(2)}%`} icon="trending-up" color={C.success} />
            <StatBox label="Lock Period" value={`${goal.lockDays}d`} icon="lock" color={C.accentSecondary} />
          </View>

          {/* Projection */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Projection</Text>
            <View style={styles.projRow}>
              <View>
                <Text style={styles.projLabel}>Principal</Text>
                <Text style={styles.projVal}>${goal.targetAmount.toFixed(2)}</Text>
              </View>
              <View>
                <Text style={styles.projLabel}>Est. Yield</Text>
                <Text style={[styles.projVal, { color: C.success }]}>+${projectedYield.toFixed(2)}</Text>
              </View>
              <View>
                <Text style={styles.projLabel}>Total</Text>
                <Text style={[styles.projVal, { color: C.accent }]}>${projectedFinal.toFixed(2)}</Text>
              </View>
            </View>
            <Text style={styles.projMeta}>
              Maturity: {new Date(goal.endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
            </Text>
          </View>

          {/* Vault Info */}
          {vault && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>YO Vault</Text>
              <View style={styles.vaultInfo}>
                <View style={styles.vaultIcon}>
                  <Text style={styles.vaultIconText}>{vault.assetSymbol?.slice(0, 3) || '?'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.vaultName}>{vault.name}</Text>
                  <Text style={styles.vaultSub}>{vault.chainName} · {vault.tvlFormatted} TVL</Text>
                </View>
                <Text style={styles.vaultApy}>{vault.apyFormatted}</Text>
              </View>
            </View>
          )}

          {/* Transaction History */}
          {goal.txHashes.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Transactions</Text>
              {goal.txHashes.map((hash, i) => (
                <Pressable
                  key={hash}
                  onPress={() => Linking.openURL(`https://basescan.org/tx/${hash}`)}
                  style={styles.txRow}
                >
                  <Feather name="arrow-up-right" size={14} color={C.success} />
                  <Text style={styles.txHash}>{hash.slice(0, 10)}...{hash.slice(-8)}</Text>
                  <Feather name="external-link" size={12} color={C.textTertiary} />
                </Pressable>
              ))}
            </View>
          )}

          {/* Success hash */}
          {txHash && (
            <View style={styles.txSuccess}>
              <Feather name="check-circle" size={16} color={C.success} />
              <Text style={styles.txSuccessText}>TX: {txHash.slice(0, 12)}...</Text>
              <Pressable onPress={() => Linking.openURL(`https://basescan.org/tx/${txHash}`)}>
                <Feather name="external-link" size={14} color={C.accent} />
              </Pressable>
            </View>
          )}

          {/* Deposit form */}
          {showDeposit && (
            <View style={styles.depositCard}>
              <Text style={styles.cardTitle}>Deposit Funds</Text>
              <Text style={styles.depositSub}>
                Funds will be deposited into the {vault?.name || goal.vaultId} vault via YO Protocol
              </Text>
              <View style={styles.depositInputWrap}>
                <Text style={styles.dollarSign}>$</Text>
                <TextInput
                  style={styles.depositInput}
                  placeholder="0.00"
                  placeholderTextColor={C.textTertiary}
                  value={depositAmount}
                  onChangeText={setDepositAmount}
                  keyboardType="decimal-pad"
                  selectionColor={C.accent}
                  autoFocus
                />
                <Text style={styles.depositCurrency}>{goal.currency}</Text>
              </View>
              <View style={styles.depositActions}>
                <Pressable
                  onPress={() => setShowDeposit(false)}
                  style={styles.cancelDepositBtn}
                >
                  <Text style={styles.cancelDepositText}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={handleDeposit}
                  disabled={isDepositing}
                  style={({ pressed }) => [styles.confirmDepositBtn, { opacity: pressed || isDepositing ? 0.7 : 1 }]}
                >
                  {isDepositing ? (
                    <ActivityIndicator color="#000" size="small" />
                  ) : (
                    <Text style={styles.confirmDepositText}>Confirm Deposit</Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}

          {/* Actions */}
          {goal.status === 'active' && (
            <View style={styles.actionButtons}>
              {!showDeposit && (
                <Pressable
                  onPress={() => {
                    if (!isConnected) {
                      router.push('/connect-wallet');
                      return;
                    }
                    setShowDeposit(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  }}
                  style={({ pressed }) => [styles.depositBtn, { opacity: pressed ? 0.85 : 1 }]}
                >
                  <LinearGradient
                    colors={['#c5a752', '#a08835']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.depositBtnGradient}
                  >
                    <Feather name="arrow-down" size={18} color="#000" />
                    <Text style={styles.depositBtnText}>Deposit</Text>
                  </LinearGradient>
                </Pressable>
              )}

              <Pressable
                onPress={handleWithdraw}
                disabled={isRedeeming}
                style={({ pressed }) => [styles.withdrawBtn, { opacity: pressed || isRedeeming ? 0.8 : 1 }]}
              >
                {isRedeeming ? (
                  <ActivityIndicator color={C.error} size="small" />
                ) : (
                  <>
                    <Feather name="arrow-up" size={18} color={C.error} />
                    <Text style={styles.withdrawBtnText}>Withdraw</Text>
                  </>
                )}
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function StatBox({ label, value, icon, color }: any) {
  return (
    <View style={[styles.statBox, { borderColor: color + '25' }]}>
      <Feather name={icon} size={16} color={color} />
      <Text style={styles.statBoxVal}>{value}</Text>
      <Text style={styles.statBoxLbl}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  center: { flex: 1, alignItems: 'center', paddingHorizontal: 20, gap: 12 },
  notFoundText: { fontFamily: 'Inter_600SemiBold', fontSize: 18, color: C.textSecondary },
  backBtnCenter: {
    backgroundColor: C.card,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  backBtnText: { fontFamily: 'Inter_500Medium', fontSize: 15, color: C.text },
  hero: { paddingHorizontal: 20, paddingBottom: 28, gap: 20 },
  heroHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#ffffff10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.errorGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroContent: { alignItems: 'center', gap: 8 },
  heroEmoji: { fontSize: 48 },
  heroName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    color: C.text,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typeBadge: { borderRadius: 8, paddingVertical: 3, paddingHorizontal: 10 },
  safelockBadge: { backgroundColor: C.accentGlow },
  targetBadge: { backgroundColor: '#7c5cfa18' },
  typeBadgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  heroCurrency: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.textSecondary },
  heroAmount: { alignItems: 'center', gap: 4 },
  heroAmountLabel: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.textSecondary },
  heroAmountValue: { fontFamily: 'Inter_700Bold', fontSize: 40, color: C.text, letterSpacing: -1 },
  heroYield: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroYieldText: { fontFamily: 'Inter_500Medium', fontSize: 13, color: C.success },
  body: { padding: 20, gap: 14 },
  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    gap: 12,
  },
  cardTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.textSecondary },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressPct: { fontFamily: 'Inter_700Bold', fontSize: 18, color: C.accent },
  progressBg: { height: 8, backgroundColor: C.border, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: C.accent, borderRadius: 4 },
  progressMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  progressMeta1: { fontFamily: 'Inter_400Regular', fontSize: 12, color: C.textSecondary },
  statsRow: { flexDirection: 'row', gap: 10 },
  statBox: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  statBoxVal: { fontFamily: 'Inter_700Bold', fontSize: 18, color: C.text },
  statBoxLbl: { fontFamily: 'Inter_400Regular', fontSize: 11, color: C.textSecondary },
  projRow: { flexDirection: 'row', justifyContent: 'space-between' },
  projLabel: { fontFamily: 'Inter_400Regular', fontSize: 12, color: C.textSecondary },
  projVal: { fontFamily: 'Inter_700Bold', fontSize: 18, color: C.text },
  projMeta: { fontFamily: 'Inter_400Regular', fontSize: 12, color: C.textSecondary },
  vaultInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  vaultIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.accentGlow,
    borderWidth: 1,
    borderColor: C.accent + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vaultIconText: { fontFamily: 'Inter_700Bold', fontSize: 11, color: C.accent },
  vaultName: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: C.text },
  vaultSub: { fontFamily: 'Inter_400Regular', fontSize: 12, color: C.textSecondary },
  vaultApy: { fontFamily: 'Inter_700Bold', fontSize: 18, color: C.success },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  txHash: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 13, color: C.textSecondary },
  txSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.successGlow,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: C.success + '30',
  },
  txSuccessText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 13, color: C.success },
  depositCard: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: C.accent + '40',
    gap: 12,
  },
  depositSub: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.textSecondary },
  depositInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.backgroundSecondary,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.accent + '40',
    paddingHorizontal: 16,
    gap: 8,
  },
  dollarSign: { fontFamily: 'Inter_700Bold', fontSize: 24, color: C.textSecondary },
  depositInput: {
    flex: 1,
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: C.text,
    paddingVertical: 16,
  },
  depositCurrency: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: C.textSecondary },
  depositActions: { flexDirection: 'row', gap: 10 },
  cancelDepositBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: C.backgroundSecondary,
    borderWidth: 1,
    borderColor: C.border,
  },
  cancelDepositText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.textSecondary },
  confirmDepositBtn: {
    flex: 2,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: C.accent,
  },
  confirmDepositText: { fontFamily: 'Inter_700Bold', fontSize: 15, color: '#000' },
  actionButtons: { gap: 10 },
  depositBtn: { borderRadius: 14, overflow: 'hidden' },
  depositBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 8,
  },
  depositBtnText: { fontFamily: 'Inter_700Bold', fontSize: 17, color: '#000' },
  withdrawBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
    backgroundColor: C.errorGlow,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.error + '30',
  },
  withdrawBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 16, color: C.error },
});
