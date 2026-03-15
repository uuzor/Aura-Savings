import { useQuery } from '@tanstack/react-query';
import { createApiClient, getVaults } from '@yo-protocol/core';

const BASE_CHAIN_ID = 8453;

export interface YoVaultData {
  id: string;
  name: string;
  symbol: string;
  address: string;
  apy: number;
  apyFormatted: string;
  tvl: number;
  tvlFormatted: string;
  asset: string;
  assetSymbol: string;
  chainId: number;
  chainName: string;
  riskRating?: string;
  merklRewardApy?: number;
}

const apiClient = createApiClient();

function parseApy(yieldData: any): number {
  if (!yieldData) return 0;
  const val = yieldData.net ?? yieldData.value ?? yieldData.gross ?? 0;
  const num = typeof val === 'number' ? val : parseFloat(val) || 0;
  // YO API returns values as decimals (0.05 = 5%) or percentages (5.0 = 5%)
  // If value > 2, treat as already in percentage form; otherwise multiply by 100
  return num > 2 ? num : num * 100;
}

function parseTvl(tvlData: any): number {
  if (!tvlData) return 0;
  const val = tvlData.value ?? tvlData;
  return typeof val === 'number' ? val : parseFloat(val) || 0;
}

function formatTvl(tvl: number): string {
  if (tvl >= 1_000_000) return `$${(tvl / 1_000_000).toFixed(2)}M`;
  if (tvl >= 1000) return `$${(tvl / 1000).toFixed(1)}K`;
  return `$${tvl.toFixed(0)}`;
}

export function useYoVaults() {
  return useQuery<YoVaultData[]>({
    queryKey: ['yo-vaults'],
    queryFn: async () => {
      try {
        const vaults = await getVaults(apiClient);
        if (!vaults || !Array.isArray(vaults)) return [];
        return vaults.map((v: any) => {
          const apy = parseApy(v.yield);
          const merklApy = v.merklRewardYield ? parseFloat(v.merklRewardYield) * 100 : 0;
          const tvl = parseTvl(v.tvl);
          return {
            id: v.id || v.contracts?.vaultAddress || v.vaultAddress || '',
            name: v.name || v.metadata?.name || '',
            symbol: v.shareAsset?.symbol || v.symbol || '',
            address: v.contracts?.vaultAddress || v.vaultAddress || '',
            apy,
            apyFormatted: `${(apy + merklApy).toFixed(2)}%`,
            tvl,
            tvlFormatted: formatTvl(tvl),
            asset: v.asset?.address || '',
            assetSymbol: v.asset?.symbol || v.assetSymbol || '',
            chainId: v.chain?.id || v.chainId || 1,
            chainName: v.chain?.name || v.chainName || 'Ethereum',
            merklRewardApy: merklApy || undefined,
          };
        });
      } catch (err) {
        console.warn('Failed to fetch YO vaults:', err);
        return [];
      }
    },
    staleTime: 60000,
    retry: 2,
  });
}

export function useBaseVaults() {
  const { data: allVaults, ...rest } = useYoVaults();
  const baseVaults = allVaults?.filter(
    (v) =>
      v.chainId === BASE_CHAIN_ID &&
      (v.assetSymbol?.toLowerCase().includes('usd') ||
        v.assetSymbol?.toLowerCase().includes('usdt'))
  );
  return { data: baseVaults, ...rest };
}

export function useBestUsdVault() {
  const { data: vaults } = useYoVaults();
  if (!vaults?.length) return null;
  const usdVaults = vaults.filter((v) =>
    v.assetSymbol?.toLowerCase().includes('usd')
  );
  if (!usdVaults.length) return vaults[0];
  return usdVaults.sort((a, b) => b.apy - a.apy)[0];
}
