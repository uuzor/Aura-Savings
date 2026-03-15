import { useQuery } from '@tanstack/react-query';
import { createApiClient } from '@yo-protocol/core';

const apiClient = createApiClient();

export function useUserVaultPerformance(address: string | null, vaultAddress: string | null) {
  return useQuery({
    queryKey: ['user-performance', address, vaultAddress],
    queryFn: async () => {
      if (!address || !vaultAddress) return null;
      try {
        const { getUserPerformance } = await import('@yo-protocol/core');
        const perf = await getUserPerformance(apiClient, 'base', vaultAddress, address);
        return perf;
      } catch {
        return null;
      }
    },
    enabled: !!address && !!vaultAddress,
    staleTime: 30000,
  });
}

export function useUserAllBalances(address: string | null) {
  return useQuery({
    queryKey: ['user-balances', address],
    queryFn: async () => {
      if (!address) return null;
      try {
        return null;
      } catch {
        return null;
      }
    },
    enabled: !!address,
    staleTime: 30000,
  });
}
