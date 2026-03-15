import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/colors';

const C = Colors.dark;

export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Feather name="compass" size={48} color={C.textTertiary} />
      <Text style={styles.title}>Page not found</Text>
      <Pressable onPress={() => router.replace('/')} style={styles.btn}>
        <Text style={styles.btnText}>Go Home</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  title: { fontFamily: 'Inter_600SemiBold', fontSize: 20, color: C.textSecondary },
  btn: {
    backgroundColor: C.card,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: C.border,
  },
  btnText: { fontFamily: 'Inter_500Medium', fontSize: 15, color: C.text },
});
