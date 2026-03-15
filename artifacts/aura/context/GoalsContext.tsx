import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const GOALS_KEY = '@aura_goals_v2';

export type GoalType = 'safelock' | 'target';
export type GoalStatus = 'active' | 'completed' | 'withdrawn';

export interface Goal {
  id: string;
  name: string;
  type: GoalType;
  targetAmount: number;
  currentAmount: number;
  depositedShares: number;
  currency: 'USDC' | 'USDT';
  vaultId: string;
  vaultAddress: string;
  lockDays: number;
  startDate: string;
  endDate: string;
  status: GoalStatus;
  txHashes: string[];
  emoji: string;
  projectedApy: number;
}

interface GoalsContextValue {
  goals: Goal[];
  addGoal: (goal: Omit<Goal, 'id' | 'startDate' | 'status' | 'txHashes'>) => Promise<string>;
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
  addTransaction: (goalId: string, hash: string, amount: number, shares: number) => Promise<void>;
  totalDeposited: number;
  totalYieldEarned: number;
  isLoading: boolean;
}

const GoalsContext = createContext<GoalsContextValue>({
  goals: [],
  addGoal: async () => '',
  updateGoal: async () => {},
  removeGoal: async () => {},
  addTransaction: async () => {},
  totalDeposited: 0,
  totalYieldEarned: 0,
  isLoading: true,
});

export function GoalsProvider({ children }: { children: ReactNode }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    try {
      const stored = await AsyncStorage.getItem(GOALS_KEY);
      if (stored) setGoals(JSON.parse(stored));
    } catch {}
    setIsLoading(false);
  };

  const saveGoals = async (updated: Goal[]) => {
    await AsyncStorage.setItem(GOALS_KEY, JSON.stringify(updated));
    setGoals(updated);
  };

  const addGoal = async (goalData: Omit<Goal, 'id' | 'startDate' | 'status' | 'txHashes'>): Promise<string> => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newGoal: Goal = {
      ...goalData,
      id,
      startDate: new Date().toISOString(),
      status: 'active',
      txHashes: [],
    };
    const updated = [...goals, newGoal];
    await saveGoals(updated);
    return id;
  };

  const updateGoal = async (id: string, updates: Partial<Goal>) => {
    const updated = goals.map((g) => (g.id === id ? { ...g, ...updates } : g));
    await saveGoals(updated);
  };

  const removeGoal = async (id: string) => {
    const updated = goals.filter((g) => g.id !== id);
    await saveGoals(updated);
  };

  const addTransaction = async (goalId: string, hash: string, amount: number, shares: number) => {
    const updated = goals.map((g) => {
      if (g.id === goalId) {
        return {
          ...g,
          currentAmount: g.currentAmount + amount,
          depositedShares: g.depositedShares + shares,
          txHashes: [...g.txHashes, hash],
        };
      }
      return g;
    });
    await saveGoals(updated);
  };

  const totalDeposited = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalYieldEarned = goals.reduce((sum, g) => {
    const daysActive = Math.floor(
      (Date.now() - new Date(g.startDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    const yieldEarned = g.currentAmount * (g.projectedApy / 100) * (daysActive / 365);
    return sum + yieldEarned;
  }, 0);

  return (
    <GoalsContext.Provider
      value={{
        goals,
        addGoal,
        updateGoal,
        removeGoal,
        addTransaction,
        totalDeposited,
        totalYieldEarned,
        isLoading,
      }}
    >
      {children}
    </GoalsContext.Provider>
  );
}

export function useGoals() {
  return useContext(GoalsContext);
}
