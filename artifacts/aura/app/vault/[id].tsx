import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/colors';
import { useYoVaults } from '@/hooks/useYoVaults';

const C = Colors.dark;

export default function VaultDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: vaults } = useYoVaults();
  const topPaddingWeb = Platform.OS === 'web' ? 67 : 0;

  const decodedId = decodeURIComponent(id || '');
  const vault = vaults?.find((v) => v.id === decodedId);

  if (!vault) {
    return (
      <View style={[styles.container, { paddingTop: topPaddingWeb }]}>
        <LinearGradient colors={['#0d1524', '#080a0f']} style={StyleSheet.absoluteFill} />
        <View style={[styles.center, { paddingTop: insets.top + 60 }]}>
          <Text style={styles.notFoundText}>Vault not found</Text>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: topPaddingWeb }]}>
      <LinearGradient colors={['#0d1524', '#080a0f']} style={StyleSheet.absoluteFill} />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <LinearGradient
          colors={['#1a2540', '#0f1525']}
          style={[styles.hero, { paddingTop: insets.top + 16 }]}
        >
          <Pressable onPress={() => router.back()} style={styles.heroBackBtn}>
            <Feather name="chevron-left" size={24} color={C.text} />
          </Pressable>

          <View style={styles.heroIcon}>
            <Text style={styles.heroIconText}>{vault.assetSymbol?.slice(0, 3) || '?'}</Text>
          </View>
          <Text style={styles.heroName}>{vault.name}</Text>
          <Text style={styles.heroChain}>{vault.chainName} · {vault.assetSymbol}</Text>

          <View style={styles.heroBigApy}>
            <Text style={styles.heroApyValue}>{vault.apyFormatted}</Text>
            <Text style={styles.heroApyLabel}>Annual Yield</Text>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {/* Key Stats */}
          <View style={styles.statsRow}>
            <StatBox label="TVL" value={vault.tvlFormatted} icon="layers" color={C.accent} />
            <StatBox label="Chain" value={vault.chainName} icon="globe" color={C.accentSecondary} />
            <StatBox
              label="Risk"
              value={vault.apy > 15 ? 'High' : vault.apy > 8 ? 'Med' : 'Low'}
              icon="shield"
              color={vault.apy > 15 ? C.warning : C.success}
            />
          </View>

          {/* About */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>About This Vault</Text>
            <Text style={styles.cardText}>
              {vault.name} is a risk-adjusted ERC-4626 vault on {vault.chainName}, curated by
              YO Protocol. It accepts {vault.assetSymbol} deposits and generates yield through
              carefully selected DeFi strategies, rated by Exponential.fi for risk transparency.
            </Text>
            {vault.merklRewardApy ? (
              <View style={styles.merklBadge}>
                <Feather name="gift" size={14} color={C.accentSecondary} />
                <Text style={styles.merklText}>
                  +{vault.merklRewardApy.toFixed(2)}% Merkl Reward APY
                </Text>
              </View>
            ) : null}
          </View>

          {/* Contract */}
          {vault.address && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Contract</Text>
              <Pressable
                onPress={() => Linking.openURL(`https://basescan.org/address/${vault.address}`)}
                style={styles.contractRow}
              >
                <Feather name="code" size={14} color={C.textSecondary} />
                <Text style={styles.contractAddr}>{vault.address.slice(0, 16)}...{vault.address.slice(-10)}</Text>
                <Feather name="external-link" size={14} color={C.accent} />
              </Pressable>
            </View>
          )}

          {/* Save CTA */}
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push({
                pathname: '/create-goal',
                params: {
                  vaultId: vault.id,
                  vaultAddress: vault.address,
                  apy: vault.apy.toString(),
                  assetSymbol: vault.assetSymbol,
                },
              });
            }}
            style={({ pressed }) => [styles.saveBtn, { opacity: pressed ? 0.85 : 1 }]}
          >
            <LinearGradient
              colors={['#c5a752', '#a08835']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveBtnGradient}
            >
              <Feather name="target" size={18} color="#000" />
              <Text style={styles.saveBtnText}>Create Savings Goal</Text>
            </LinearGradient>
          </Pressable>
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
  center: { flex: 1, alignItems: 'center', gap: 12 },
  notFoundText: { fontFamily: 'Inter_600SemiBold', fontSize: 18, color: C.textSecondary },
  backBtn: {
    backgroundColor: C.card,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  backBtnText: { fontFamily: 'Inter_500Medium', fontSize: 15, color: C.text },
  hero: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  heroBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#ffffff10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: C.accentGlow,
    borderWidth: 1,
    borderColor: C.accent + '30',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 8,
  },
  heroIconText: { fontFamily: 'Inter_700Bold', fontSize: 20, color: C.accent },
  heroName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    color: C.text,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  heroChain: { fontFamily: 'Inter_400Regular', fontSize: 14, color: C.textSecondary, textAlign: 'center' },
  heroBigApy: { alignItems: 'center', paddingVertical: 8 },
  heroApyValue: { fontFamily: 'Inter_700Bold', fontSize: 52, color: C.success, letterSpacing: -2 },
  heroApyLabel: { fontFamily: 'Inter_400Regular', fontSize: 14, color: C.textSecondary },
  body: { padding: 20, gap: 14 },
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
  statBoxVal: { fontFamily: 'Inter_700Bold', fontSize: 15, color: C.text },
  statBoxLbl: { fontFamily: 'Inter_400Regular', fontSize: 11, color: C.textSecondary },
  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    gap: 12,
  },
  cardTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.textSecondary },
  cardText: { fontFamily: 'Inter_400Regular', fontSize: 14, color: C.text, lineHeight: 22 },
  merklBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#7c5cfa18',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 6,
    alignSelf: 'flex-start',
  },
  merklText: { fontFamily: 'Inter_500Medium', fontSize: 13, color: C.accentSecondary },
  contractRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.backgroundSecondary,
    borderRadius: 10,
    padding: 12,
  },
  contractAddr: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 13, color: C.text },
  saveBtn: { borderRadius: 16, overflow: 'hidden' },
  saveBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  saveBtnText: { fontFamily: 'Inter_700Bold', fontSize: 17, color: '#000' },
});
