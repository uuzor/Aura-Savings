import { VAULTS } from '@yo-protocol/core';
import { useVaults } from '@yo-protocol/react';

export type VaultKey = keyof typeof VAULTS;

const CHAIN_NAMES: Record<number, string> = {
  1: 'Ethereum',
  8453: 'Base',
  42161: 'Arbitrum',
};

function formatTvl(tvl: number | null): string {
  if (tvl === null) return '—';
  if (tvl >= 1_000_000) return `$${(tvl / 1_000_000).toFixed(2)}M`;
  if (tvl >= 1000) return `$${(tvl / 1000).toFixed(1)}K`;
  return `$${tvl.toFixed(0)}`;
}

function parseApy(yieldData: unknown): number {
  if (!yieldData || typeof yieldData !== 'object') return 0;
  const y = yieldData as Record<string, unknown>;
  const val = y['net'] ?? y['value'] ?? y['gross'] ?? 0;
  const num = typeof val === 'number' ? val : parseFloat(String(val)) || 0;
  return num > 2 ? num : num * 100;
}

function parseTvl(tvlData: unknown): number {
  if (tvlData === null || tvlData === undefined) return 0;
  if (typeof tvlData === 'object') {
    const t = tvlData as Record<string, unknown>;
    const val = t['value'] ?? tvlData;
    return typeof val === 'number' ? val : parseFloat(String(val)) || 0;
  }
  return typeof tvlData === 'number' ? tvlData : parseFloat(String(tvlData)) || 0;
}

export interface EnrichedVault {
  key: VaultKey;
  address: string;
  name: string;
  symbol: string;
  network: string;
  chains: number[];
  chainNames: string[];
  underlying: {
    symbol: string;
    decimals: number;
    address: Record<string, string>;
  };
  apy: number | null;
  apyFormatted: string;
  tvl: number | null;
  tvlFormatted: string;
  merklRewardApy: number | null;
  isLive: boolean;
}

export function useEnrichedVaults() {
  const { vaults: liveVaults, isLoading, isError, error } = useVaults();

  const liveByAddress = new Map<string, Record<string, unknown>>();
  if (Array.isArray(liveVaults)) {
    for (const v of liveVaults as unknown[]) {
      const vObj = v as Record<string, unknown>;
      const contracts = vObj['contracts'] as Record<string, unknown> | undefined;
      const addr = (contracts?.['vaultAddress'] ?? vObj['vaultAddress'] ?? vObj['address'] ?? '') as string;
      if (addr) liveByAddress.set(addr.toLowerCase(), vObj);
    }
  }

  const enriched: EnrichedVault[] = (Object.keys(VAULTS) as VaultKey[]).map((key) => {
    const meta = VAULTS[key];
    const live = liveByAddress.get(meta.address.toLowerCase());

    const apy = live ? parseApy(live['yield']) : null;
    const merklRaw = live ? (live['merklRewardYield'] as string | undefined) : null;
    const merklApy = merklRaw ? parseFloat(merklRaw) * 100 : null;
    const tvl = live ? parseTvl(live['tvl']) : null;

    return {
      key,
      address: meta.address,
      name: meta.name,
      symbol: meta.symbol,
      network: meta.network,
      chains: [...meta.chains],
      chainNames: meta.chains.map((c) => CHAIN_NAMES[c] ?? String(c)),
      underlying: {
        symbol: meta.underlying.symbol,
        decimals: meta.underlying.decimals,
        address: meta.underlying.address as Record<string, string>,
      },
      apy,
      apyFormatted: apy !== null ? `${(apy + (merklApy ?? 0)).toFixed(2)}%` : '—',
      tvl,
      tvlFormatted: formatTvl(tvl),
      merklRewardApy: merklApy,
      isLive: !!live,
    };
  });

  return { vaults: enriched, isLoading, isError, error };
}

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
  merklRewardApy?: number;
}

export function useYoVaults() {
  const { vaults, isLoading, isError } = useEnrichedVaults();

  const data: YoVaultData[] = vaults.map((v) => ({
    id: v.address,
    name: v.name,
    symbol: v.symbol,
    address: v.address,
    apy: v.apy ?? 0,
    apyFormatted: v.apyFormatted,
    tvl: v.tvl ?? 0,
    tvlFormatted: v.tvlFormatted,
    asset: '',
    assetSymbol: v.underlying.symbol,
    chainId: v.chains[0] ?? 1,
    chainName: v.chainNames[0] ?? 'Ethereum',
    merklRewardApy: v.merklRewardApy ?? undefined,
  }));

  return { data, isLoading, isError, refetch: () => {} };
}

export function useBestUsdVault() {
  const { vaults } = useEnrichedVaults();
  if (!vaults.length) return null;
  const usdVaults = vaults.filter((v) =>
    v.underlying.symbol.toLowerCase().includes('usd')
  );
  const pool = usdVaults.length ? usdVaults : vaults;
  return pool.filter((v) => v.apy !== null).sort((a, b) => (b.apy ?? 0) - (a.apy ?? 0))[0] ?? pool[0];
}
