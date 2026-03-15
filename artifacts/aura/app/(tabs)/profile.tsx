import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import {
  Alert,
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
import { useGoals } from '@/context/GoalsContext';
import { useWallet } from '@/context/WalletContext';

const C = Colors.dark;

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { address, isConnected, disconnectWallet } = useWallet();
  const { goals, totalDeposited, totalYieldEarned } = useGoals();
  const topPaddingWeb = Platform.OS === 'web' ? 67 : 0;
  const bottomPaddingWeb = Platform.OS === 'web' ? 34 : 0;

  const activeGoals = goals.filter((g) => g.status === 'active').length;
  const completedGoals = goals.filter((g) => g.status === 'completed').length;
  const totalTxs = goals.reduce((s, g) => s + g.txHashes.length, 0);

  const handleDisconnect = () => {
    Alert.alert(
      'Disconnect Wallet',
      'Are you sure you want to disconnect your wallet?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            await disconnectWallet();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: topPaddingWeb }]}>
      <LinearGradient colors={['#0d1524', '#080a0f']} style={StyleSheet.absoluteFill} />

      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 100 + bottomPaddingWeb,
          paddingHorizontal: 20,
          gap: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Profile</Text>

        {/* Wallet Card */}
        {isConnected ? (
          <View style={styles.walletCard}>
            <LinearGradient
              colors={['#1a2540', '#0f1525']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.walletGradient}
            >
              <View style={styles.walletTop}>
                <View style={styles.avatarCircle}>
                  <Feather name="shield" size={22} color={C.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.walletLabel}>Connected Wallet</Text>
                  <Text style={styles.walletAddress}>
                    {address?.slice(0, 10)}...{address?.slice(-8)}
                  </Text>
                </View>
                <View style={styles.connectedBadge}>
                  <View style={styles.greenDot} />
                  <Text style={styles.connectedText}>Base</Text>
                </View>
              </View>

              <Pressable
                onPress={() => {
                  Linking.openURL(`https://basescan.org/address/${address}`);
                }}
                style={styles.explorerBtn}
              >
                <Feather name="external-link" size={14} color={C.accent} />
                <Text style={styles.explorerText}>View on Basescan</Text>
              </Pressable>
            </LinearGradient>
          </View>
        ) : (
          <Pressable
            onPress={() => router.push('/connect-wallet')}
            style={({ pressed }) => [styles.connectCard, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Feather name="link" size={28} color={C.accent} />
            <Text style={styles.connectTitle}>Connect Your Wallet</Text>
            <Text style={styles.connectSub}>
              Link a wallet to deposit into YO vaults and track your on-chain savings
            </Text>
            <View style={styles.connectBtnInline}>
              <Text style={styles.connectBtnText}>Connect</Text>
            </View>
          </Pressable>
        )}

        {/* Stats */}
        <View style={styles.statsGrid}>
          <StatCard label="Total Saved" value={`$${totalDeposited.toFixed(2)}`} icon="dollar-sign" color={C.success} />
          <StatCard label="Yield Earned" value={`$${totalYieldEarned.toFixed(4)}`} icon="trending-up" color={C.accent} />
          <StatCard label="Active Goals" value={`${activeGoals}`} icon="target" color={C.accentSecondary} />
          <StatCard label="Completed" value={`${completedGoals}`} icon="check-circle" color={C.success} />
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.menuCard}>
            <MenuItem
              icon="info"
              label="About YO Protocol"
              onPress={() => Linking.openURL('https://yo.xyz')}
            />
            <MenuItem
              icon="shield"
              label="Security & Risk"
              onPress={() => Linking.openURL('https://exponential.fi')}
            />
            <MenuItem
              icon="file-text"
              label="YO Docs"
              onPress={() => Linking.openURL('https://docs.yo.xyz')}
            />
            <MenuItem
              icon="github"
              label="Open Source"
              onPress={() => Linking.openURL('https://github.com/yo-xyz/yo-kit')}
              isLast
            />
          </View>
        </View>

        {/* Protocol Info */}
        <View style={styles.protocolInfo}>
          <Text style={styles.protocolTitle}>Powered by YO Protocol</Text>
          <Text style={styles.protocolText}>
            Aura uses YO's risk-adjusted ERC-4626 vaults on Base. Your funds earn real
            yield from carefully curated DeFi strategies, rated by Exponential.fi.
          </Text>
          <View style={styles.protocolBadges}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>ERC-4626</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Base Network</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Non-custodial</Text>
            </View>
          </View>
        </View>

        {/* Disconnect */}
        {isConnected && (
          <Pressable
            onPress={handleDisconnect}
            style={({ pressed }) => [styles.disconnectBtn, { opacity: pressed ? 0.8 : 1 }]}
          >
            <Feather name="log-out" size={16} color={C.error} />
            <Text style={styles.disconnectText}>Disconnect Wallet</Text>
          </Pressable>
        )}

        <Text style={styles.version}>Aura v1.0 · Built with YO SDK</Text>
      </ScrollView>
    </View>
  );
}

function StatCard({ label, value, icon, color }: any) {
  return (
    <View style={[styles.statCard, { borderColor: color + '30' }]}>
      <Feather name={icon} size={16} color={color} />
      <Text style={styles.statVal}>{value}</Text>
      <Text style={styles.statLbl}>{label}</Text>
    </View>
  );
}

function MenuItem({ icon, label, onPress, isLast }: any) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        !isLast && { borderBottomWidth: 1, borderBottomColor: C.border },
        { opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Feather name={icon} size={16} color={C.textSecondary} />
      <Text style={styles.menuLabel}>{label}</Text>
      <Feather name="chevron-right" size={16} color={C.textTertiary} />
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
  walletCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
  },
  walletGradient: { padding: 20, gap: 16 },
  walletTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: C.accentGlow,
    borderWidth: 1,
    borderColor: C.accent + '40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  walletAddress: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: C.text,
    letterSpacing: 0.3,
  },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.successGlow,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 10,
    gap: 4,
  },
  greenDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.success },
  connectedText: { fontFamily: 'Inter_500Medium', fontSize: 12, color: C.success },
  explorerBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  explorerText: { fontFamily: 'Inter_500Medium', fontSize: 13, color: C.accent },
  connectCard: {
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    gap: 10,
  },
  connectTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: C.text,
  },
  connectSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  connectBtnInline: {
    marginTop: 4,
    backgroundColor: C.accent,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 32,
  },
  connectBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: '#000' },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 6,
    alignItems: 'flex-start',
  },
  statVal: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: C.text,
  },
  statLbl: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  section: { gap: 10 },
  sectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: C.text,
  },
  menuCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  menuLabel: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    color: C.text,
  },
  protocolInfo: {
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: C.border,
    gap: 10,
  },
  protocolTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: C.text,
  },
  protocolText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 20,
  },
  protocolBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: {
    backgroundColor: C.backgroundSecondary,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  badgeText: { fontFamily: 'Inter_500Medium', fontSize: 12, color: C.textSecondary },
  disconnectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.errorGlow,
    borderRadius: 14,
    paddingVertical: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: C.error + '30',
  },
  disconnectText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.error },
  version: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textTertiary,
    textAlign: 'center',
  },
});
