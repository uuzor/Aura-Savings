import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/colors';
import { useWallet } from '@/context/WalletContext';

const C = Colors.dark;

function isValidAddress(addr: string) {
  return /^0x[0-9a-fA-F]{40}$/.test(addr);
}

export default function ConnectWalletScreen() {
  const insets = useSafeAreaInsets();
  const { connectWallet, isConnected, address, disconnectWallet } = useWallet();
  const [inputAddress, setInputAddress] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const topPaddingWeb = Platform.OS === 'web' ? 67 : 0;

  const handleConnect = async () => {
    const trimmed = inputAddress.trim();
    if (!isValidAddress(trimmed)) {
      Alert.alert('Invalid Address', 'Please enter a valid Ethereum address (0x...)');
      return;
    }
    setIsConnecting(true);
    try {
      await connectWallet(trimmed);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (err) {
      Alert.alert('Error', 'Failed to connect wallet');
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { paddingTop: topPaddingWeb }]}
    >
      <LinearGradient colors={['#0d1524', '#080a0f']} style={StyleSheet.absoluteFill} />

      {/* Handle bar */}
      <View style={[styles.handleBar, { marginTop: insets.top + 16 }]}>
        <View style={styles.handle} />
      </View>

      <View style={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {/* Icon */}
        <View style={styles.iconWrap}>
          <LinearGradient
            colors={['#c5a75218', '#c5a75208']}
            style={styles.iconGradient}
          >
            <Feather name="shield" size={36} color={C.accent} />
          </LinearGradient>
        </View>

        <Text style={styles.title}>Connect Wallet</Text>
        <Text style={styles.subtitle}>
          Enter your wallet address to track your savings and execute deposits into
          YO Protocol vaults on Base.
        </Text>

        {isConnected ? (
          <View style={styles.connectedSection}>
            <View style={styles.connectedCard}>
              <View style={styles.connectedRow}>
                <View style={styles.connectedDot} />
                <Text style={styles.connectedLabel}>Connected</Text>
              </View>
              <Text style={styles.connectedAddress}>
                {address?.slice(0, 12)}...{address?.slice(-10)}
              </Text>
            </View>
            <Pressable
              onPress={async () => {
                await disconnectWallet();
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                router.back();
              }}
              style={({ pressed }) => [styles.disconnectBtn, { opacity: pressed ? 0.8 : 1 }]}
            >
              <Text style={styles.disconnectText}>Disconnect</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.form}>
            {/* Address input */}
            <View style={styles.inputWrap}>
              <Feather name="link-2" size={16} color={C.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="0x..."
                placeholderTextColor={C.textTertiary}
                value={inputAddress}
                onChangeText={setInputAddress}
                autoCapitalize="none"
                autoCorrect={false}
                selectionColor={C.accent}
              />
            </View>

            <Pressable
              onPress={handleConnect}
              disabled={isConnecting || !inputAddress}
              style={({ pressed }) => [
                styles.connectBtn,
                { opacity: pressed || isConnecting || !inputAddress ? 0.6 : 1 },
              ]}
            >
              <LinearGradient
                colors={['#c5a752', '#a08835']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.connectBtnGradient}
              >
                <Text style={styles.connectBtnText}>
                  {isConnecting ? 'Connecting...' : 'Connect Wallet'}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        )}

        {/* Info */}
        <View style={styles.infoSection}>
          <InfoRow icon="eye" text="View-only mode — track your portfolio securely" />
          <InfoRow icon="lock" text="Non-custodial — you always own your keys" />
          <InfoRow icon="zap" text="Live data from YO Protocol on Base network" />
        </View>

        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.cancelBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function InfoRow({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.infoRow}>
      <Feather name={icon as any} size={14} color={C.accent} />
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  handleBar: { alignItems: 'center', marginBottom: 20 },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    gap: 20,
    alignItems: 'center',
  },
  iconWrap: { marginTop: 20 },
  iconGradient: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.accent + '30',
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    color: C.text,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 10,
  },
  form: { width: '100%', gap: 12 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
  },
  inputIcon: { marginRight: 8 },
  input: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: C.text,
    paddingVertical: 16,
  },
  connectBtn: { borderRadius: 14, overflow: 'hidden' },
  connectBtnGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  connectBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: '#000',
  },
  connectedSection: { width: '100%', gap: 12 },
  connectedCard: {
    backgroundColor: C.successGlow,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: C.success + '40',
    gap: 8,
  },
  connectedRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  connectedDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.success },
  connectedLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: C.success },
  connectedAddress: { fontFamily: 'Inter_500Medium', fontSize: 13, color: C.text },
  disconnectBtn: {
    backgroundColor: C.errorGlow,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.error + '30',
  },
  disconnectText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.error },
  infoSection: { width: '100%', gap: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.textSecondary },
  cancelBtn: { paddingVertical: 8 },
  cancelText: { fontFamily: 'Inter_500Medium', fontSize: 15, color: C.textSecondary },
});
