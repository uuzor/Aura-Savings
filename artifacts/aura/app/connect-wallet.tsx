import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount, useConnect, useDisconnect } from 'wagmi';

import Colors from '@/constants/colors';
import { wcConnector } from '@/lib/wagmi';

const C = Colors.dark;

const POPULAR_WALLETS = [
  { name: 'MetaMask', scheme: 'metamask', icon: '🦊' },
  { name: 'Rainbow', scheme: 'rainbow', icon: '🌈' },
  { name: 'Trust', scheme: 'trust', icon: '🛡️' },
  { name: 'Coinbase', scheme: 'cbwallet', icon: '🔵' },
  { name: 'Argent', scheme: 'argent', icon: '🔷' },
  { name: 'Zerion', scheme: 'zerion', icon: '⚡' },
];

export default function ConnectWalletScreen() {
  const insets = useSafeAreaInsets();
  const { address, isConnected } = useAccount();
  const { connect, isPending, error: connectError } = useConnect();
  const { disconnect } = useDisconnect();
  const [wcUri, setWcUri] = useState<string | null>(null);
  const [uriCopied, setUriCopied] = useState(false);
  const topPaddingWeb = Platform.OS === 'web' ? 67 : 0;

  useEffect(() => {
    const handler = (msg: { type: string; data?: unknown }) => {
      if (msg.type === 'display_uri') setWcUri(msg.data as string);
    };
    wcConnector.emitter?.on('message', handler);
    return () => { wcConnector.emitter?.off('message', handler); };
  }, []);

  useEffect(() => {
    if (isConnected) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setWcUri(null);
      router.back();
    }
  }, [isConnected]);

  useEffect(() => {
    if (connectError) Alert.alert('Connection Failed', connectError.message);
  }, [connectError]);

  const handleConnect = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    connect({ connector: wcConnector });
  };

  const handleOpenWallet = (scheme: string) => {
    if (!wcUri) { handleConnect(); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const deepLink = `${scheme}://wc?uri=${encodeURIComponent(wcUri)}`;
    Linking.openURL(deepLink).catch(() =>
      Alert.alert('Wallet not found', `Please install ${scheme} or copy the URI manually.`)
    );
  };

  const handleCopyUri = async () => {
    if (!wcUri) return;
    try {
      const { setString } = await import('expo-clipboard');
      await setString(wcUri);
      setUriCopied(true);
      setTimeout(() => setUriCopied(false), 2000);
    } catch {
      Alert.alert('WalletConnect URI', wcUri);
    }
  };

  const shortAddr = address ? `${address.slice(0, 8)}...${address.slice(-6)}` : null;

  return (
    <View style={[styles.container, { paddingTop: topPaddingWeb }]}>
      <LinearGradient colors={['#0d1524', '#080a0f']} style={StyleSheet.absoluteFill} />

      <View style={[styles.handleBar, { marginTop: insets.top + 16 }]}>
        <View style={styles.handle} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.iconWrap}>
          <LinearGradient colors={['#c5a75218', '#c5a75208']} style={styles.iconGradient}>
            <Feather name="link" size={36} color={C.accent} />
          </LinearGradient>
        </View>

        <Text style={styles.title}>Connect Wallet</Text>
        <Text style={styles.subtitle}>
          Connect your self-custodial wallet to start earning yield on your savings via YO Protocol.
        </Text>

        {isConnected && address ? (
          <View style={styles.connectedSection}>
            <View style={styles.connectedCard}>
              <View style={styles.connectedRow}>
                <View style={styles.connectedDot} />
                <Text style={styles.connectedLabel}>Connected</Text>
              </View>
              <Text style={styles.connectedAddress}>{shortAddr}</Text>
            </View>
            <Pressable
              onPress={() => {
                disconnect();
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
              style={({ pressed }) => [styles.disconnectBtn, { opacity: pressed ? 0.8 : 1 }]}
            >
              <Text style={styles.disconnectText}>Disconnect</Text>
            </Pressable>
          </View>
        ) : !wcUri ? (
          <View style={styles.connectSection}>
            <Pressable
              onPress={handleConnect}
              disabled={isPending}
              style={({ pressed }) => [styles.wcBtn, { opacity: isPending || pressed ? 0.8 : 1 }]}
            >
              <LinearGradient colors={['#c5a752', '#a8893e']} style={styles.wcBtnGradient}>
                {isPending ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <>
                    <Feather name="link-2" size={18} color="#000" />
                    <Text style={styles.wcBtnText}>Connect via WalletConnect</Text>
                  </>
                )}
              </LinearGradient>
            </Pressable>

            <View style={styles.infoSection}>
              <InfoRow icon="shield" text="Your keys, your coins — fully self-custodial" />
              <InfoRow icon="zap" text="Works with MetaMask, Rainbow, Trust & more" />
              <InfoRow icon="lock" text="We never store or see your private keys" />
            </View>
          </View>
        ) : (
          <View style={styles.uriSection}>
            <View style={styles.pendingBadge}>
              <ActivityIndicator size="small" color={C.accent} />
              <Text style={styles.pendingText}>Waiting for wallet approval…</Text>
            </View>

            <Text style={styles.walletListLabel}>Open with your wallet</Text>
            <View style={styles.walletGrid}>
              {POPULAR_WALLETS.map((w) => (
                <Pressable
                  key={w.scheme}
                  onPress={() => handleOpenWallet(w.scheme)}
                  style={({ pressed }) => [styles.walletItem, { opacity: pressed ? 0.7 : 1 }]}
                >
                  <Text style={styles.walletEmoji}>{w.icon}</Text>
                  <Text style={styles.walletName}>{w.name}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable onPress={handleCopyUri} style={styles.copyUriBtn}>
              <Feather name={uriCopied ? 'check' : 'copy'} size={14} color={C.textSecondary} />
              <Text style={styles.copyUriText}>
                {uriCopied ? 'Copied!' : 'Copy WalletConnect URI'}
              </Text>
            </Pressable>

            <Pressable onPress={() => setWcUri(null)} style={styles.cancelSmall}>
              <Text style={styles.cancelSmallText}>Cancel</Text>
            </Pressable>
          </View>
        )}

        <Pressable onPress={() => router.back()} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function InfoRow({ icon, text }: { icon: React.ComponentProps<typeof Feather>['name']; text: string }) {
  return (
    <View style={styles.infoRow}>
      <Feather name={icon} size={14} color={C.accent} />
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  handleBar: { alignItems: 'center', marginBottom: 8 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: C.border },
  content: { paddingHorizontal: 24, paddingTop: 8, alignItems: 'center', gap: 20 },
  iconWrap: { marginTop: 16 },
  iconGradient: {
    width: 80, height: 80, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: C.accent + '30',
  },
  title: {
    fontFamily: 'Inter_700Bold', fontSize: 26, color: C.text,
    textAlign: 'center', letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular', fontSize: 14, color: C.textSecondary,
    textAlign: 'center', lineHeight: 22, paddingHorizontal: 16,
  },
  connectedSection: { width: '100%', gap: 12 },
  connectedCard: {
    backgroundColor: C.successGlow, borderRadius: 16, padding: 18,
    borderWidth: 1, borderColor: C.success + '40', gap: 8,
  },
  connectedRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  connectedDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.success },
  connectedLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: C.success },
  connectedAddress: { fontFamily: 'Inter_500Medium', fontSize: 13, color: C.text },
  disconnectBtn: {
    backgroundColor: C.errorGlow, borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', borderWidth: 1, borderColor: C.error + '30',
  },
  disconnectText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.error },
  connectSection: { width: '100%', gap: 16 },
  wcBtn: { borderRadius: 14, overflow: 'hidden', width: '100%' },
  wcBtnGradient: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 16, gap: 10,
  },
  wcBtnText: { fontFamily: 'Inter_700Bold', fontSize: 16, color: '#000' },
  uriSection: { width: '100%', gap: 14 },
  pendingBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: C.accentGlow, borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: C.accent + '30',
  },
  pendingText: { fontFamily: 'Inter_500Medium', fontSize: 13, color: C.accent },
  walletListLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: C.text },
  walletGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  walletItem: {
    width: '30%', backgroundColor: C.card, borderRadius: 14,
    borderWidth: 1, borderColor: C.border, alignItems: 'center',
    paddingVertical: 12, gap: 6,
  },
  walletEmoji: { fontSize: 24 },
  walletName: {
    fontFamily: 'Inter_500Medium', fontSize: 11,
    color: C.textSecondary, textAlign: 'center',
  },
  copyUriBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center',
    paddingVertical: 8, paddingHorizontal: 14,
    backgroundColor: C.card, borderRadius: 10, borderWidth: 1, borderColor: C.border,
  },
  copyUriText: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.textSecondary },
  cancelSmall: { alignSelf: 'center', paddingVertical: 6 },
  cancelSmallText: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.textTertiary },
  infoSection: { gap: 10, width: '100%' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.textSecondary, flex: 1 },
  cancelBtn: { paddingVertical: 8 },
  cancelText: { fontFamily: 'Inter_500Medium', fontSize: 15, color: C.textSecondary },
});
