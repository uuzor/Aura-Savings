import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/colors';
import { useGoals } from '@/context/GoalsContext';
import { useWallet } from '@/context/WalletContext';
import { useYoVaults } from '@/hooks/useYoVaults';

const C = Colors.dark;

function formatCurrency(amount: number, decimals = 2) {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 1000) return `$${(amount / 1000).toFixed(2)}K`;
  return `$${amount.toFixed(decimals)}`;
}

function daysLeft(endDate: string) {
  const diff = new Date(endDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { isConnected, address } = useWallet();
  const { goals, totalDeposited, totalYieldEarned, isLoading: goalsLoading } = useGoals();
  const { data: vaults, isLoading: vaultsLoading, refetch } = useYoVaults();
  const [refreshing, setRefreshing] = React.useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const activeGoals = goals.filter((g) => g.status === 'active');
  const bestVault = vaults?.sort((a, b) => b.apy - a.apy)[0];
  const topPaddingWeb = Platform.OS === 'web' ? 67 : 0;
  const bottomPaddingWeb = Platform.OS === 'web' ? 34 : 0;

  return (
    <View style={[styles.container, { paddingTop: topPaddingWeb }]}>
      <LinearGradient
        colors={['#0d1524', '#080a0f']}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 100 + bottomPaddingWeb,
          paddingHorizontal: 20,
          gap: 20,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={C.accent}
          />
        }
      >
        {/* Header */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>
                {isConnected
                  ? `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}`
                  : 'Welcome to'}
              </Text>
              <Text style={styles.appName}>Aura</Text>
            </View>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/connect-wallet');
              }}
              style={styles.walletBtn}
            >
              <View style={[styles.walletDot, { backgroundColor: isConnected ? C.success : C.error }]} />
              <Text style={styles.walletBtnText}>
                {isConnected
                  ? `${address?.slice(0, 6)}...${address?.slice(-4)}`
                  : 'Connect'}
              </Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Portfolio Card */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <LinearGradient
            colors={['#1a2540', '#0f1525']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.portfolioCard}
          >
            <View style={styles.portfolioInner}>
              <Text style={styles.portfolioLabel}>Total Saved</Text>
              <Text style={styles.portfolioAmount}>
                {formatCurrency(totalDeposited)}
              </Text>
              <View style={styles.portfolioMeta}>
                <View style={styles.yieldBadge}>
                  <Feather name="trending-up" size={12} color={C.success} />
                  <Text style={styles.yieldText}>
                    +{formatCurrency(totalYieldEarned)} earned
                  </Text>
                </View>
                {bestVault && (
                  <Text style={styles.apyText}>
                    Up to {bestVault.apyFormatted} APY
                  </Text>
                )}
              </View>
            </View>

            {/* Stat row */}
            <View style={styles.statRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{activeGoals.length}</Text>
                <Text style={styles.statLabel}>Active Goals</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {goals.filter((g) => g.status === 'completed').length}
                </Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>Base</Text>
                <Text style={styles.statLabel}>Network</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Yield Earned Banner */}
        {totalYieldEarned > 0.001 && (
          <View style={styles.yieldBanner}>
            <Feather name="zap" size={16} color={C.accent} />
            <Text style={styles.yieldBannerText}>
              You earned{' '}
              <Text style={{ color: C.accent, fontFamily: 'Inter_600SemiBold' }}>
                {formatCurrency(totalYieldEarned, 4)}
              </Text>{' '}
              while sleeping
            </Text>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionRow}>
            <QuickAction
              icon="plus-circle"
              label="New Goal"
              color={C.accent}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                router.push('/create-goal');
              }}
            />
            <QuickAction
              icon="trending-up"
              label="Explore"
              color={C.accentSecondary}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/(tabs)/vaults');
              }}
            />
            <QuickAction
              icon="download"
              label="Withdraw"
              color={C.success}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/(tabs)/goals');
              }}
            />
          </View>
        </View>

        {/* Active Goals */}
        {activeGoals.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Goals</Text>
              <Pressable onPress={() => router.push('/(tabs)/goals')}>
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </View>
            {activeGoals.slice(0, 3).map((goal) => (
              <GoalCard key={goal.id} goal={goal} />
            ))}
          </View>
        )}

        {/* Live Vaults */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Live Vaults</Text>
            <Pressable onPress={() => router.push('/(tabs)/vaults')}>
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </View>
          {vaultsLoading ? (
            <View style={styles.loadingCard}>
              <Text style={styles.loadingText}>Fetching live vault rates...</Text>
            </View>
          ) : vaults && vaults.length > 0 ? (
            vaults.slice(0, 3).map((vault) => (
              <VaultRow key={vault.id} vault={vault} />
            ))
          ) : (
            <View style={styles.loadingCard}>
              <Text style={styles.loadingText}>No vaults available</Text>
            </View>
          )}
        </View>

        {/* Connect CTA if not connected */}
        {!isConnected && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push('/connect-wallet');
            }}
            style={({ pressed }) => [styles.connectCta, { opacity: pressed ? 0.85 : 1 }]}
          >
            <LinearGradient
              colors={['#c5a752', '#a08835']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.connectCtaGradient}
            >
              <Feather name="shield" size={18} color="#000" />
              <Text style={styles.connectCtaText}>Connect Wallet to Deposit</Text>
            </LinearGradient>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

function QuickAction({
  icon,
  label,
  color,
  onPress,
}: {
  icon: string;
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={[styles.actionIcon, { backgroundColor: `${color}18` }]}>
        <Feather name={icon as any} size={20} color={color} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

function GoalCard({ goal }: { goal: any }) {
  const progress = Math.min(goal.currentAmount / goal.targetAmount, 1);
  const days = daysLeft(goal.endDate);

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/goal/${goal.id}`);
      }}
      style={({ pressed }) => [styles.goalCard, { opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={styles.goalCardInner}>
        <View style={styles.goalLeft}>
          <Text style={styles.goalEmoji}>{goal.emoji}</Text>
          <View style={styles.goalInfo}>
            <Text style={styles.goalName}>{goal.name}</Text>
            <Text style={styles.goalSub}>
              {goal.type === 'safelock' ? `${days}d left` : `${goal.currency}`}
            </Text>
          </View>
        </View>
        <View style={styles.goalRight}>
          <Text style={styles.goalAmount}>
            ${goal.currentAmount.toFixed(2)}
          </Text>
          <Text style={styles.goalTarget}>of ${goal.targetAmount}</Text>
        </View>
      </View>
      <View style={styles.progressBg}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>
    </Pressable>
  );
}

function VaultRow({ vault }: { vault: any }) {
  return (
    <Pressable
      onPress={() => router.push(`/vault/${vault.id}`)}
      style={({ pressed }) => [styles.vaultRow, { opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={styles.vaultLeft}>
        <View style={styles.vaultIcon}>
          <Text style={styles.vaultIconText}>
            {vault.assetSymbol?.slice(0, 2) || '??'}
          </Text>
        </View>
        <View>
          <Text style={styles.vaultName}>{vault.name}</Text>
          <Text style={styles.vaultChain}>{vault.chainName} · {vault.tvlFormatted} TVL</Text>
        </View>
      </View>
      <View style={styles.vaultRight}>
        <Text style={styles.vaultApy}>{vault.apyFormatted}</Text>
        <Text style={styles.vaultApyLabel}>APY</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: C.textSecondary,
  },
  appName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: C.text,
    letterSpacing: -0.5,
  },
  walletBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    gap: 6,
  },
  walletDot: { width: 7, height: 7, borderRadius: 4 },
  walletBtnText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: C.text,
  },
  portfolioCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
  },
  portfolioInner: { padding: 24 },
  portfolioLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: C.textSecondary,
    marginBottom: 8,
  },
  portfolioAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 42,
    color: C.text,
    letterSpacing: -1,
  },
  portfolioMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  yieldBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.successGlow,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
    gap: 4,
  },
  yieldText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: C.success,
  },
  apyText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: C.accent,
  },
  statRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: C.text,
  },
  statLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: C.textSecondary,
  },
  statDivider: { width: 1, backgroundColor: C.border },
  yieldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.accentGlow,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.accent + '30',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  yieldBannerText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: C.textSecondary,
    flex: 1,
  },
  section: { gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 17,
    color: C.text,
  },
  seeAll: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: C.accent,
  },
  actionRow: { flexDirection: 'row', gap: 12 },
  actionBtn: { flex: 1, alignItems: 'center', gap: 8 },
  actionIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  actionLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: C.textSecondary,
  },
  goalCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    gap: 12,
  },
  goalCardInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalEmoji: { fontSize: 28 },
  goalInfo: { gap: 2 },
  goalName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: C.text,
  },
  goalSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  goalRight: { alignItems: 'flex-end', gap: 2 },
  goalAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: C.text,
  },
  goalTarget: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  progressBg: {
    height: 4,
    backgroundColor: C.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: C.accent,
    borderRadius: 2,
  },
  vaultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  vaultLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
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
  vaultIconText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12,
    color: C.accent,
  },
  vaultName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: C.text,
  },
  vaultChain: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  vaultRight: { alignItems: 'flex-end' },
  vaultApy: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: C.success,
  },
  vaultApyLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: C.textSecondary,
  },
  loadingCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  loadingText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: C.textSecondary,
  },
  connectCta: { borderRadius: 16, overflow: 'hidden' },
  connectCtaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  connectCtaText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: '#000',
  },
});
