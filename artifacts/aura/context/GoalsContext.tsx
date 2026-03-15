import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from 'react';
import { useAccount } from 'wagmi';

const API_BASE =
  process.env['EXPO_PUBLIC_DOMAIN']
    ? `https://${process.env['EXPO_PUBLIC_DOMAIN']}/api`
    : '/api';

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

function rowToGoal(row: Record<string, unknown>): Goal {
  return {
    id: row['id'] as string,
    name: row['name'] as string,
    emoji: (row['emoji'] as string) ?? '🎯',
    type: row['type'] as GoalType,
    vaultId: (row['vault_id'] as string) ?? '',
    vaultAddress: (row['vault_address'] as string) ?? '',
    targetAmount: Number(row['target_amount'] ?? 0),
    currentAmount: Number(row['current_amount'] ?? 0),
    depositedShares: Number(row['deposited_shares'] ?? 0),
    currency: (row['currency'] as 'USDC' | 'USDT') ?? 'USDC',
    lockDays: Number(row['lock_days'] ?? 0),
    startDate: row['start_date'] as string,
    endDate: row['end_date'] as string,
    status: (row['status'] as GoalStatus) ?? 'active',
    txHashes: (row['tx_hashes'] as string[]) ?? [],
    projectedApy: Number(row['projected_apy'] ?? 0),
  };
}

export function GoalsProvider({ children }: { children: ReactNode }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { address } = useAccount();

  useEffect(() => {
    if (address) {
      loadGoals(address);
    } else {
      setGoals([]);
      setIsLoading(false);
    }
  }, [address]);

  const loadGoals = async (walletAddress: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/goals/${walletAddress.toLowerCase()}`);
      if (res.ok) {
        const data = await res.json();
        setGoals((data.goals as Record<string, unknown>[]).map(rowToGoal));
      }
    } catch (err) {
      console.warn('Failed to load goals from API:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const addGoal = async (goalData: Omit<Goal, 'id' | 'startDate' | 'status' | 'txHashes'>): Promise<string> => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const startDate = new Date().toISOString();
    const newGoal: Goal = { ...goalData, id, startDate, status: 'active', txHashes: [] };

    try {
      const res = await fetch(`${API_BASE}/goals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newGoal,
          walletAddress: address?.toLowerCase() ?? '',
          vaultSymbol: goalData.vaultId ?? '',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const saved = rowToGoal(data.goal as Record<string, unknown>);
        setGoals((prev) => [...prev, saved]);
        return saved.id;
      }
    } catch (err) {
      console.warn('Failed to save goal to API:', err);
    }
    setGoals((prev) => [...prev, newGoal]);
    return id;
  };

  const updateGoal = async (id: string, updates: Partial<Goal>) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...updates } : g)));
    try {
      await fetch(`${API_BASE}/goals/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
    } catch (err) {
      console.warn('Failed to update goal in API:', err);
    }
  };

  const removeGoal = async (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    try {
      await fetch(`${API_BASE}/goals/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.warn('Failed to delete goal from API:', err);
    }
  };

  const addTransaction = async (goalId: string, hash: string, amount: number, shares: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const updated = {
          ...g,
          currentAmount: g.currentAmount + amount,
          depositedShares: g.depositedShares + shares,
          txHashes: [...g.txHashes, hash],
        };
        fetch(`${API_BASE}/goals/${goalId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            currentAmount: updated.currentAmount,
            depositedShares: updated.depositedShares,
            txHashes: updated.txHashes,
          }),
        }).catch(console.warn);
        return updated;
      })
    );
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
