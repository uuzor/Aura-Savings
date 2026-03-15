import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { useYoVaults, type YoVaultData } from '@/hooks/useYoVaults';

const C = Colors.dark;

type ChainFilter = 'all' | 'base' | 'ethereum' | 'arbitrum';

const CHAIN_IDS: Record<ChainFilter, number | null> = {
  all: null,
  base: 8453,
  ethereum: 1,
  arbitrum: 42161,
};

function getRiskColor(apy: number) {
  if (apy > 15) return C.warning;
  if (apy > 8) return C.success;
  return C.textSecondary;
}

function getRiskLabel(apy: number) {
  if (apy > 15) return 'High';
  if (apy > 8) return 'Medium';
  return 'Low';
}

export default function VaultsScreen() {
  const insets = useSafeAreaInsets();
  const { data: vaults, isLoading, isError, refetch } = useYoVaults();
  const [chainFilter, setChainFilter] = useState<ChainFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const topPaddingWeb = Platform.OS === 'web' ? 67 : 0;
  const bottomPaddingWeb = Platform.OS === 'web' ? 34 : 0;

  const filtered = vaults?.filter((v) => {
    const chainId = CHAIN_IDS[chainFilter];
    if (chainId === null) return true;
    return v.chainId === chainId;
  }) ?? [];

  const sorted = [...filtered].sort((a, b) => b.apy - a.apy);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const totalTvl = sorted.reduce((sum, v) => sum + v.tvl, 0);

  return (
    <View style={[styles.container, { paddingTop: topPaddingWeb }]}>
      <LinearGradient colors={['#0d1524', '#080a0f']} style={StyleSheet.absoluteFill} />

      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 100 + bottomPaddingWeb,
          paddingHorizontal: 20,
          gap: 20,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={C.accent} />
        }
      >
        {/* Header */}
        <View>
          <Text style={styles.title}>Live Vaults</Text>
          <Text style={styles.subtitle}>Powered by YO Protocol · Risk-adjusted yields</Text>
        </View>

        {/* Stats bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statVal}>
              {totalTvl >= 1_000_000
                ? `$${(totalTvl / 1_000_000).toFixed(1)}M`
                : `$${(totalTvl / 1000).toFixed(0)}K`}
            </Text>
            <Text style={styles.statLbl}>Total TVL</Text>
          </View>
          <View style={styles.statDiv} />
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{sorted.length}</Text>
            <Text style={styles.statLbl}>Vaults</Text>
          </View>
          <View style={styles.statDiv} />
          <View style={styles.statItem}>
            <Text style={styles.statVal}>
              {sorted.length > 0
                ? `${(sorted.reduce((s, v) => s + v.apy, 0) / sorted.length).toFixed(1)}%`
                : '—'}
            </Text>
            <Text style={styles.statLbl}>Avg APY</Text>
          </View>
        </View>

        {/* Chain filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {(['all', 'base', 'ethereum', 'arbitrum'] as ChainFilter[]).map((f) => (
            <Pressable
              key={f}
              onPress={() => setChainFilter(f)}
              style={[styles.filterChip, chainFilter === f && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, chainFilter === f && styles.filterTextActive]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Vault list */}
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={C.accent} />
            <Text style={styles.loadingText}>Fetching live vault data...</Text>
          </View>
        ) : isError ? (
          <View style={styles.center}>
            <Feather name="wifi-off" size={32} color={C.textTertiary} />
            <Text style={styles.loadingText}>Failed to load vaults</Text>
            <Pressable onPress={() => refetch()} style={styles.retryBtn}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : sorted.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.loadingText}>No vaults on this chain</Text>
          </View>
        ) : (
          sorted.map((vault) => <VaultCard key={vault.id} vault={vault} />)
        )}
      </ScrollView>
    </View>
  );
}

function VaultCard({ vault }: { vault: YoVaultData }) {
  const riskColor = getRiskColor(vault.apy);
  const riskLabel = getRiskLabel(vault.apy);

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/vault/${encodeURIComponent(vault.id)}`);
      }}
      style={({ pressed }) => [styles.vaultCard, { opacity: pressed ? 0.85 : 1 }]}
    >
      {/* Header */}
      <View style={styles.vaultHeader}>
        <View style={styles.vaultIconWrap}>
          <Text style={styles.vaultIconText}>
            {vault.assetSymbol?.slice(0, 3) || '?'}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.vaultName}>{vault.name}</Text>
          <View style={styles.vaultMeta}>
            <Text style={styles.chainTag}>{vault.chainName}</Text>
            <Text style={styles.dot}>·</Text>
            <Text style={styles.vaultAsset}>{vault.assetSymbol}</Text>
          </View>
        </View>
        <View style={styles.apyBox}>
          <Text style={styles.apyValue}>{vault.apyFormatted}</Text>
          <Text style={styles.apyLabel}>APY</Text>
        </View>
      </View>

      {/* Stats */}
      <View style={styles.vaultStats}>
        <View style={styles.vaultStatItem}>
          <Text style={styles.vaultStatVal}>{vault.tvlFormatted}</Text>
          <Text style={styles.vaultStatLbl}>TVL</Text>
        </View>
        <View style={styles.vaultStatItem}>
          <View style={[styles.riskBadge, { backgroundColor: riskColor + '18' }]}>
            <View style={[styles.riskDot, { backgroundColor: riskColor }]} />
            <Text style={[styles.riskLabel, { color: riskColor }]}>{riskLabel} Risk</Text>
          </View>
          <Text style={styles.vaultStatLbl}>Risk Rating</Text>
        </View>
        {vault.merklRewardApy ? (
          <View style={styles.vaultStatItem}>
            <Text style={[styles.vaultStatVal, { color: C.accentSecondary }]}>
              +{vault.merklRewardApy.toFixed(2)}%
            </Text>
            <Text style={styles.vaultStatLbl}>Merkl Bonus</Text>
          </View>
        ) : null}
      </View>

      {/* Save button */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push({
            pathname: '/create-goal',
            params: { vaultId: vault.id, vaultAddress: vault.address, apy: vault.apy, assetSymbol: vault.assetSymbol },
          });
        }}
        style={({ pressed }) => [styles.saveBtn, { opacity: pressed ? 0.8 : 1 }]}
      >
        <Text style={styles.saveBtnText}>Save with this Vault</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: C.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: C.textSecondary,
    marginTop: 4,
  },
  statsBar: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 2 },
  statVal: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: C.text,
  },
  statLbl: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: C.textSecondary,
  },
  statDiv: { width: 1, backgroundColor: C.border, marginHorizontal: 4 },
  filterChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  filterChipActive: {
    backgroundColor: C.accentGlow,
    borderColor: C.accent + '60',
  },
  filterText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: C.textSecondary,
  },
  filterTextActive: { color: C.accent },
  center: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  loadingText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: C.textSecondary,
  },
  retryBtn: {
    backgroundColor: C.card,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: C.border,
  },
  retryText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: C.accent,
  },
  vaultCard: {
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    gap: 16,
  },
  vaultHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  vaultIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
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
    fontSize: 16,
    color: C.text,
  },
  vaultMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chainTag: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  dot: { color: C.textTertiary, fontSize: 12 },
  vaultAsset: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  apyBox: { alignItems: 'flex-end' },
  apyValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    color: C.success,
  },
  apyLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: C.textSecondary,
  },
  vaultStats: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 14,
    gap: 16,
  },
  vaultStatItem: { flex: 1, gap: 4 },
  vaultStatVal: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: C.text,
  },
  vaultStatLbl: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: C.textSecondary,
  },
  riskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 8,
    gap: 4,
    alignSelf: 'flex-start',
  },
  riskDot: { width: 6, height: 6, borderRadius: 3 },
  riskLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  saveBtn: {
    backgroundColor: C.accentGlow,
    borderWidth: 1,
    borderColor: C.accent + '50',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: C.accent,
  },
});
