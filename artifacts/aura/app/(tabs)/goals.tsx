import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/colors';
import { useGoals, type Goal } from '@/context/GoalsContext';

const C = Colors.dark;

const GOAL_EMOJIS = ['🎯', '💻', '🏠', '✈️', '💰', '🎓', '🚗', '💍', '🏋️', '📱'];

type FilterType = 'all' | 'safelock' | 'target' | 'completed';

function daysLeft(endDate: string) {
  const diff = new Date(endDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function getProgress(goal: Goal) {
  return Math.min(goal.currentAmount / goal.targetAmount, 1);
}

export default function GoalsScreen() {
  const insets = useSafeAreaInsets();
  const { goals, totalDeposited, totalYieldEarned } = useGoals();
  const [filter, setFilter] = useState<FilterType>('all');

  const topPaddingWeb = Platform.OS === 'web' ? 67 : 0;
  const bottomPaddingWeb = Platform.OS === 'web' ? 34 : 0;

  const filtered = goals.filter((g) => {
    if (filter === 'all') return g.status === 'active';
    if (filter === 'completed') return g.status === 'completed';
    if (filter === 'safelock') return g.type === 'safelock' && g.status === 'active';
    if (filter === 'target') return g.type === 'target' && g.status === 'active';
    return true;
  });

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
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>My Goals</Text>
            <Text style={styles.subtitle}>{goals.filter((g) => g.status === 'active').length} active savings</Text>
          </View>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push('/create-goal');
            }}
            style={({ pressed }) => [styles.addBtn, { opacity: pressed ? 0.8 : 1 }]}
          >
            <Feather name="plus" size={20} color="#000" />
          </Pressable>
        </View>

        {/* Filter tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {(['all', 'safelock', 'target', 'completed'] as FilterType[]).map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f === 'all' ? 'Active' : f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Goals list */}
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="target" size={40} color={C.textTertiary} />
            <Text style={styles.emptyTitle}>No goals yet</Text>
            <Text style={styles.emptyText}>
              Start saving with intention. Create your first goal.
            </Text>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                router.push('/create-goal');
              }}
              style={styles.createBtn}
            >
              <Text style={styles.createBtnText}>Create Goal</Text>
            </Pressable>
          </View>
        ) : (
          filtered.map((goal) => <GoalDetailCard key={goal.id} goal={goal} />)
        )}
      </ScrollView>
    </View>
  );
}

function GoalDetailCard({ goal }: { goal: Goal }) {
  const progress = getProgress(goal);
  const days = daysLeft(goal.endDate);
  const isComplete = goal.status === 'completed';

  const projectedYield = goal.currentAmount * (goal.projectedApy / 100) *
    Math.max(1, Math.floor((new Date(goal.endDate).getTime() - new Date(goal.startDate).getTime()) / (1000 * 60 * 60 * 24))) / 365;

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/goal/${goal.id}`);
      }}
      style={({ pressed }) => [styles.goalCard, { opacity: pressed ? 0.85 : 1 }]}
    >
      {/* Top row */}
      <View style={styles.goalTop}>
        <View style={styles.goalLeft}>
          <View style={styles.emojiContainer}>
            <Text style={styles.goalEmoji}>{goal.emoji}</Text>
          </View>
          <View style={{ gap: 3 }}>
            <Text style={styles.goalName}>{goal.name}</Text>
            <View style={styles.goalBadgeRow}>
              <View style={[styles.typeBadge, goal.type === 'safelock' ? styles.safelockBadge : styles.targetBadge]}>
                <Text style={[styles.typeBadgeText, goal.type === 'safelock' ? styles.safelockText : styles.targetText]}>
                  {goal.type === 'safelock' ? 'Safelock' : 'Target'}
                </Text>
              </View>
              <Text style={styles.goalCurrency}>{goal.currency}</Text>
            </View>
          </View>
        </View>
        <View style={styles.goalRight}>
          <Text style={styles.currentAmount}>${goal.currentAmount.toFixed(2)}</Text>
          <Text style={styles.targetAmount}>of ${goal.targetAmount}</Text>
        </View>
      </View>

      {/* Progress bar */}
      <View>
        <View style={styles.progressBg}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <View style={styles.progressMeta}>
          <Text style={styles.progressPct}>{(progress * 100).toFixed(1)}%</Text>
          {!isComplete && (
            <Text style={styles.daysLeft}>
              {goal.type === 'safelock' && days > 0 ? `${days} days left` : `${goal.projectedApy.toFixed(2)}% APY`}
            </Text>
          )}
        </View>
      </View>

      {/* Bottom stats */}
      <View style={styles.goalStats}>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>${projectedYield.toFixed(2)}</Text>
          <Text style={styles.statLbl}>Projected Yield</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{goal.projectedApy.toFixed(2)}%</Text>
          <Text style={styles.statLbl}>APY</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{goal.lockDays}d</Text>
          <Text style={styles.statLbl}>Lock Period</Text>
        </View>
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
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: C.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: C.textSecondary,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 20,
    color: C.text,
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: C.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 30,
  },
  createBtn: {
    marginTop: 8,
    backgroundColor: C.accent,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  createBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#000',
  },
  goalCard: {
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    gap: 14,
  },
  goalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emojiContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: C.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalEmoji: { fontSize: 24 },
  goalBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  typeBadge: {
    borderRadius: 8,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  safelockBadge: { backgroundColor: C.accentGlow },
  targetBadge: { backgroundColor: '#7c5cfa18' },
  typeBadgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  safelockText: { color: C.accent },
  targetText: { color: C.accentSecondary },
  goalCurrency: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  goalName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: C.text,
  },
  goalRight: { alignItems: 'flex-end', gap: 2 },
  currentAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: C.text,
  },
  targetAmount: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  progressBg: {
    height: 6,
    backgroundColor: C.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: C.accent,
    borderRadius: 3,
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  progressPct: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: C.accent,
  },
  daysLeft: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: C.textSecondary,
  },
  goalStats: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 12,
  },
  statBox: { flex: 1, alignItems: 'center', gap: 2 },
  statVal: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: C.text,
  },
  statLbl: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: C.textSecondary,
  },
});
