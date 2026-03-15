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
import { useEnrichedVaults, type EnrichedVault } from '@/hooks/useYoVaults';

const C = Colors.dark;

const VAULT_EMOJI: Record<string, string> = {
  yoETH: '⟠',
  yoBTC: '₿',
  yoUSD: '$',
  yoEUR: '€',
  yoGOLD: '⬡',
  yoUSDT: '₮',
};

const VAULT_GRADIENT: Record<string, [string, string]> = {
  yoETH: ['#627EEA30', '#627EEA08'],
  yoBTC: ['#F7931A30', '#F7931A08'],
  yoUSD: ['#2775CA30', '#2775CA08'],
  yoEUR: ['#3E7DCC30', '#3E7DCC08'],
  yoGOLD: ['#FFD70030', '#FFD70008'],
  yoUSDT: ['#26A17B30', '#26A17B08'],
};

const VAULT_ACCENT: Record<string, string> = {
  yoETH: '#627EEA',
  yoBTC: '#F7931A',
  yoUSD: '#2775CA',
  yoEUR: '#3E7DCC',
  yoGOLD: '#FFD700',
  yoUSDT: '#26A17B',
};

type NetworkFilter = 'all' | 'ethereum' | 'base';

export default function VaultsScreen() {
  const insets = useSafeAreaInsets();
  const { vaults, isLoading, isError } = useEnrichedVaults();
  const [networkFilter, setNetworkFilter] = useState<NetworkFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const topPaddingWeb = Platform.OS === 'web' ? 67 : 0;
  const bottomPaddingWeb = Platform.OS === 'web' ? 34 : 0;

  const CHAIN_IDS: Record<NetworkFilter, number | null> = {
    all: null,
    ethereum: 1,
    base: 8453,
  };

  const filtered = vaults.filter((v) => {
    const cid = CHAIN_IDS[networkFilter];
    if (cid === null) return true;
    return v.chains.includes(cid);
  });

  const liveVaults = filtered.filter((v) => v.isLive);
  const totalTvl = liveVaults.reduce((s, v) => s + (v.tvl ?? 0), 0);
  const avgApy =
    liveVaults.length > 0
      ? liveVaults.reduce((s, v) => s + (v.apy ?? 0), 0) / liveVaults.length
      : null;

  const handleRefresh = async () => {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 1000));
    setRefreshing(false);
  };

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
          <Text style={styles.title}>Yield Vaults</Text>
          <Text style={styles.subtitle}>Powered by YO Protocol · ERC-4626 vaults on Ethereum & Base</Text>
        </View>

        {/* Stats bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{filtered.length}</Text>
            <Text style={styles.statLbl}>Supported Vaults</Text>
          </View>
          <View style={styles.statDiv} />
          <View style={styles.statItem}>
            <Text style={styles.statVal}>
              {isLoading
                ? '...'
                : totalTvl >= 1_000_000
                ? `$${(totalTvl / 1_000_000).toFixed(1)}M`
                : totalTvl > 0
                ? `$${(totalTvl / 1000).toFixed(0)}K`
                : '—'}
            </Text>
            <Text style={styles.statLbl}>Total TVL</Text>
          </View>
          <View style={styles.statDiv} />
          <View style={styles.statItem}>
            <Text style={styles.statVal}>
              {isLoading ? '...' : avgApy !== null ? `${avgApy.toFixed(1)}%` : '—'}
            </Text>
            <Text style={styles.statLbl}>Avg APY</Text>
          </View>
        </View>

        {/* Network filter */}
        <View style={styles.filterRow}>
          {(['all', 'base', 'ethereum'] as NetworkFilter[]).map((f) => (
            <Pressable
              key={f}
              onPress={() => setNetworkFilter(f)}
              style={[styles.filterChip, networkFilter === f && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, networkFilter === f && styles.filterTextActive]}>
                {f === 'all' ? 'All Networks' : f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Supported Vaults table header */}
        <View style={styles.tableHeader}>
          <Text style={styles.tableHeaderText}>VAULT</Text>
          <Text style={styles.tableHeaderText}>APY</Text>
          <Text style={styles.tableHeaderText}>TVL</Text>
        </View>

        {/* Vault rows */}
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={C.accent} size="large" />
            <Text style={styles.loadingText}>Fetching live vault data...</Text>
          </View>
        ) : isError ? (
          <View style={styles.center}>
            <Feather name="wifi-off" size={32} color={C.textTertiary} />
            <Text style={styles.loadingText}>Failed to load vault data</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.loadingText}>No vaults on this network</Text>
          </View>
        ) : (
          filtered.map((vault) => <VaultRow key={vault.key} vault={vault} />)
        )}

        {/* Section: Vault Cards (detailed) */}
        {!isLoading && filtered.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Vault Details</Text>
            {filtered.map((vault) => <VaultCard key={`card-${vault.key}`} vault={vault} />)}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function VaultRow({ vault }: { vault: EnrichedVault }) {
  const accent = VAULT_ACCENT[vault.key] ?? C.accent;
  const emoji = VAULT_EMOJI[vault.key] ?? '◎';

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/vault/${encodeURIComponent(vault.address)}`);
      }}
      style={({ pressed }) => [styles.tableRow, { opacity: pressed ? 0.85 : 1 }]}
    >
      {/* Vault identity */}
      <View style={styles.tableRowVault}>
        <View style={[styles.rowIcon, { backgroundColor: accent + '20', borderColor: accent + '40' }]}>
          <Text style={[styles.rowIconText, { color: accent }]}>{emoji}</Text>
        </View>
        <View style={{ gap: 2 }}>
          <Text style={styles.rowSymbol}>{vault.symbol}</Text>
          <Text style={styles.rowUnderlying}>{vault.underlying.symbol}</Text>
        </View>
      </View>

      {/* APY */}
      <View style={styles.tableRowStat}>
        {vault.isLive ? (
          <Text style={[styles.rowApy, { color: C.success }]}>{vault.apyFormatted}</Text>
        ) : (
          <View style={styles.loadingPill}>
            <ActivityIndicator size="small" color={C.textTertiary} />
          </View>
        )}
      </View>

      {/* TVL */}
      <View style={styles.tableRowStat}>
        <Text style={styles.rowTvl}>{vault.tvlFormatted}</Text>
      </View>
    </Pressable>
  );
}

function VaultCard({ vault }: { vault: EnrichedVault }) {
  const accent = VAULT_ACCENT[vault.key] ?? C.accent;
  const emoji = VAULT_EMOJI[vault.key] ?? '◎';
  const gradColors = VAULT_GRADIENT[vault.key] ?? (['#ffffff10', '#ffffff05'] as [string, string]);

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/vault/${encodeURIComponent(vault.address)}`);
      }}
      style={({ pressed }) => [styles.vaultCard, { opacity: pressed ? 0.88 : 1 }]}
    >
      <LinearGradient colors={gradColors} style={StyleSheet.absoluteFill} borderRadius={20} />

      {/* Header row */}
      <View style={styles.cardHeader}>
        <View style={[styles.cardIcon, { backgroundColor: accent + '20', borderColor: accent + '40' }]}>
          <Text style={[styles.cardIconText, { color: accent }]}>{emoji}</Text>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.cardSymbol}>{vault.symbol}</Text>
          <Text style={styles.cardName}>{vault.name}</Text>
        </View>
        {vault.isLive ? (
          <View style={styles.cardApy}>
            <Text style={[styles.cardApyValue, { color: C.success }]}>{vault.apyFormatted}</Text>
            <Text style={styles.cardApyLabel}>APY</Text>
          </View>
        ) : (
          <ActivityIndicator color={C.accent} />
        )}
      </View>

      {/* Chain badges */}
      <View style={styles.chainRow}>
        <Feather name="layers" size={12} color={C.textTertiary} />
        {vault.chainNames.map((cn) => (
          <View key={cn} style={styles.chainBadge}>
            <Text style={styles.chainBadgeText}>{cn}</Text>
          </View>
        ))}
        <Text style={styles.chainSep}>·</Text>
        <Text style={styles.underlyingText}>{vault.underlying.symbol}</Text>
      </View>

      {/* Stats */}
      <View style={styles.cardStats}>
        <View style={styles.cardStatItem}>
          <Text style={styles.cardStatVal}>{vault.tvlFormatted}</Text>
          <Text style={styles.cardStatLbl}>TVL</Text>
        </View>
        {vault.merklRewardApy ? (
          <View style={styles.cardStatItem}>
            <Text style={[styles.cardStatVal, { color: C.accentSecondary }]}>
              +{vault.merklRewardApy.toFixed(2)}%
            </Text>
            <Text style={styles.cardStatLbl}>Merkl Bonus</Text>
          </View>
        ) : null}
        <View style={styles.cardStatItem}>
          <View style={[styles.networkBadge, { backgroundColor: accent + '15', borderColor: accent + '30' }]}>
            <Text style={[styles.networkBadgeText, { color: accent }]}>{vault.network}</Text>
          </View>
          <Text style={styles.cardStatLbl}>Network</Text>
        </View>
      </View>

      {/* CTA */}
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push({
            pathname: '/create-goal',
            params: {
              vaultId: vault.key,
              vaultAddress: vault.address,
              apy: vault.apy ?? 0,
              assetSymbol: vault.underlying.symbol,
            },
          });
        }}
        style={({ pressed }) => [styles.saveBtn, { opacity: pressed ? 0.8 : 1, borderColor: accent + '50', backgroundColor: accent + '15' }]}
      >
        <Text style={[styles.saveBtnText, { color: accent }]}>Save with {vault.symbol}</Text>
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
  statVal: { fontFamily: 'Inter_700Bold', fontSize: 18, color: C.text },
  statLbl: { fontFamily: 'Inter_400Regular', fontSize: 11, color: C.textSecondary },
  statDiv: { width: 1, backgroundColor: C.border, marginHorizontal: 4 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  filterChipActive: { backgroundColor: C.accentGlow, borderColor: C.accent + '60' },
  filterText: { fontFamily: 'Inter_500Medium', fontSize: 13, color: C.textSecondary },
  filterTextActive: { color: C.accent },
  tableHeader: {
    flexDirection: 'row',
    paddingHorizontal: 4,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  tableHeaderText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: C.textTertiary,
    letterSpacing: 1,
    flex: 1,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 6,
  },
  tableRowVault: { flex: 2, flexDirection: 'row', alignItems: 'center', gap: 10 },
  tableRowStat: { flex: 1, alignItems: 'flex-start' },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconText: { fontSize: 16, fontFamily: 'Inter_700Bold' },
  rowSymbol: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: C.text },
  rowUnderlying: { fontFamily: 'Inter_400Regular', fontSize: 11, color: C.textSecondary },
  rowApy: { fontFamily: 'Inter_700Bold', fontSize: 15 },
  rowTvl: { fontFamily: 'Inter_500Medium', fontSize: 13, color: C.textSecondary },
  loadingPill: { width: 40, alignItems: 'center' },
  sectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: C.text,
    marginTop: 8,
    marginBottom: 4,
  },
  vaultCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    gap: 14,
    overflow: 'hidden',
    backgroundColor: C.card,
    marginBottom: 12,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconText: { fontSize: 22 },
  cardSymbol: { fontFamily: 'Inter_700Bold', fontSize: 17, color: C.text },
  cardName: { fontFamily: 'Inter_400Regular', fontSize: 12, color: C.textSecondary },
  cardApy: { alignItems: 'flex-end' },
  cardApyValue: { fontFamily: 'Inter_700Bold', fontSize: 22 },
  cardApyLabel: { fontFamily: 'Inter_400Regular', fontSize: 11, color: C.textSecondary },
  chainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  chainBadge: {
    backgroundColor: C.accentGlow,
    borderRadius: 6,
    paddingVertical: 2,
    paddingHorizontal: 7,
  },
  chainBadgeText: { fontFamily: 'Inter_500Medium', fontSize: 11, color: C.accent },
  chainSep: { color: C.textTertiary, fontSize: 12 },
  underlyingText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: C.textSecondary },
  cardStats: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 12,
    gap: 16,
  },
  cardStatItem: { flex: 1, gap: 4 },
  cardStatVal: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: C.text },
  cardStatLbl: { fontFamily: 'Inter_400Regular', fontSize: 11, color: C.textSecondary },
  networkBadge: {
    borderRadius: 6,
    borderWidth: 1,
    paddingVertical: 2,
    paddingHorizontal: 8,
    alignSelf: 'flex-start',
  },
  networkBadgeText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  saveBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  center: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  loadingText: { fontFamily: 'Inter_400Regular', fontSize: 14, color: C.textSecondary },
});
