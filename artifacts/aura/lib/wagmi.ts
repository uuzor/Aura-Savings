import { walletConnect } from '@wagmi/connectors';
import { createConfig, http } from 'wagmi';
import { base, mainnet } from 'wagmi/chains';

const projectId =
  process.env['EXPO_PUBLIC_WC_PROJECT_ID'] ?? 'b56e18d47c72ab683b10814fe9495694';

export const wcConnector = walletConnect({
  projectId,
  metadata: {
    name: 'Aura Savings',
    description: 'Non-custodial yield savings powered by YO Protocol',
    url: 'https://aura.savings',
    icons: ['https://aura.savings/icon.png'],
  },
  showQrModal: false,
});

export const wagmiConfig = createConfig({
  chains: [base, mainnet],
  transports: {
    [base.id]: http(),
    [mainnet.id]: http(),
  },
  connectors: [wcConnector],
});
