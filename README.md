# Aerodrome Private Frontend

A secure, self-hosted frontend for interacting with Aerodrome Finance on Base network. This application provides a privacy-focused alternative to using the public Aerodrome.finance website.

## 🔒 Security Features

- **Direct Smart Contract Interaction**: All transactions go directly to Aerodrome's smart contracts on Base
- **No Third-Party Analytics**: No tracking, analytics, or data collection
- **Self-Hosted**: Run entirely on your own infrastructure
- **Open Source**: Fully auditable codebase
- **Input Validation**: Comprehensive validation of all user inputs
- **Transaction Security**: Built-in checks for slippage, deadlines, and amounts

## 🚀 Features

### ✅ Implemented
- **Wallet Connection**: Support for Coinbase Wallet, WalletConnect, and injected wallets
- **Token Swapping**: Complete swap functionality with exact approval amounts, balance display, and quote calculation
- **Liquidity Management**: Add and remove liquidity from pools
- **Pool Analytics**: Real-time pool data, reserves, and TVL information
- **Rewards Claiming**: Claim gauge rewards and bribes
- **Gauge Voting**: Vote for gauges with veAERO tokens
- **veAERO Staking**: Complete staking system with NFT detection, lock creation, amount increases, and time extensions
- **Advanced veNFT Detection**: Automatic detection using Alchemy API with direct blockchain fallback
- **Balance Display**: Real-time token balances for both input and output tokens
- **Transaction Debugging**: Comprehensive debug information for troubleshooting

### 🔨 Next Phase Planned
- Enhanced pool analytics and historical data
- Multi-hop swap optimization
- Portfolio tracking and analytics
- Advanced bribing functionality
- Governance proposal voting

## 📋 Prerequisites

- Node.js 18+ and npm
- A Web3 wallet (Coinbase Wallet, MetaMask, etc.)
- Base network configured in your wallet

## 🛠️ Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.local.example` to `.env.local` and configure:
   ```env
   # Alchemy API Configuration for veAERO NFT Detection
   NEXT_PUBLIC_ALCHEMY_API_KEY=your_alchemy_api_key_here
   
   # Base RPC URL (using Alchemy for better rate limits)
   NEXT_PUBLIC_BASE_RPC_URL=https://base-mainnet.g.alchemy.com/v2/your_key_here
   
   # WalletConnect Project ID (optional)
   NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id_here
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📊 Smart Contract Addresses

The application interacts with the following verified Aerodrome contracts on Base:

### Core Contracts
- **Router**: `0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43`
- **Universal Router**: `0x6cb442acf35158d5eda88fe602221b67b400be3e`
- **AERO Token**: `0x940181a94a35a4569e4529a3cdfb74e38fd98631`

### Factory Contracts
- **Pool Factory**: `0x420DD381b31aEf6683db6B902084cB0FFECe40Da`
- **Factory Registry**: `0x5C3F18F06CC09CA1910767A34a20F771039E37C0`

### Voting and Rewards
- **Voter**: `0x16613524e02ad97eDfeF371bC883F2F5d6C480A5`
- **Voting Escrow (veAERO)**: `0xeBf418Fe2512e7E6bd9b87a8F0f294aCDC67e6B4`
- **Rewards Distributor**: `0x5d5Bea9f0Fc13d967511668a60a3369fD53F784F`

### Bribe Contracts
- **Bribe Factory**: `0x5C3F18F06CC09CA1910767A34a20F771039E37C0`

## 🛡️ Security Best Practices

1. **Verify Contract Addresses**: Always double-check contract addresses match official Aerodrome deployments
2. **Check Transaction Details**: Review all transaction parameters before confirming
3. **Use Reasonable Slippage**: Keep slippage tolerance low (0.5-2%) unless necessary
4. **Monitor Gas Prices**: High network congestion may require higher gas prices

## 🚨 Important Security Notes

- **Never share private keys**: This application never requests or stores private keys
- **Verify transactions**: Always review transaction details in your wallet
- **Use hardware wallets**: For large amounts, consider using a hardware wallet
- **Keep software updated**: Regularly update dependencies for security patches

## 🔧 Technical Features

### Architecture
- **Next.js 15**: Modern React framework with Turbopack
- **Wagmi v2**: React hooks for Ethereum
- **Viem**: TypeScript Ethereum library
- **Tailwind CSS**: Utility-first CSS framework

### veNFT Detection System
- **Alchemy Integration**: Primary NFT discovery method
- **Fallback Scanning**: Direct blockchain querying with rate limiting
- **Real-time Data**: Live lock amounts and expiration tracking
- **Error Handling**: Graceful degradation when APIs fail

### Token Management
- **Exact Approvals**: No over-approvals for security
- **Balance Display**: Real-time wallet balances
- **Quote Calculation**: Live swap quotes and impact
- **Slippage Protection**: Configurable slippage tolerance

## 🐛 Known Issues

- WalletConnect project configuration warnings (cosmetic only)
- Lit development mode warnings (cosmetic only)
- Some advanced multi-hop swap routes not yet optimized

## 🚀 Development Status

**Current Version**: Phase 1 Complete
- ✅ Full DeFi functionality implemented
- ✅ Advanced veNFT detection working
- ✅ Security features in place
- ✅ Production-ready codebase

**Performance**: 
- Localhost loads in ~6 seconds
- NFT detection: <30 seconds with Alchemy
- Transaction processing: Real-time

---

**⚠️ Disclaimer**: This software is provided as-is. Always verify transactions and use at your own risk. The authors are not responsible for any financial losses.
