import { createConfig, http } from 'wagmi';
import { arbitrum, base, mainnet } from 'wagmi/chains';

export const wagmiConfig = createConfig({
  chains: [base, mainnet, arbitrum],
  transports: {
    [base.id]: http(),
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
  },
});
