import { WalletConnect } from '@/components/WalletConnect'
import { TokenSwap } from '@/components/TokenSwap'
import { PoolAnalytics } from '@/components/PoolAnalytics'
import { LiquidityManager } from '@/components/LiquidityManager'
import { RewardsClaiming } from '@/components/RewardsClaiming'
import { GaugeVoting } from '@/components/GaugeVoting'
import { VeAeroStaking } from '@/components/VeAeroStaking'

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Aerodrome Private Frontend
          </h1>
          <p className="text-lg text-gray-600">
            Secure, self-hosted interface for Aerodrome Finance on Base
          </p>
        </header>

        <div className="mb-8">
          <WalletConnect />
        </div>

        <div className="grid gap-8 md:grid-cols-1 lg:grid-cols-2">
          <TokenSwap />
          <LiquidityManager />
        </div>

        <div className="mt-8">
          <PoolAnalytics />
        </div>

        <div className="mt-8">
          <RewardsClaiming />
        </div>

        <div className="mt-8">
          <GaugeVoting />
        </div>

        <div className="mt-8">
          <VeAeroStaking />
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-1 lg:grid-cols-1">

          <div className="p-6 bg-white rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Security Features</h2>
            <ul className="text-sm text-gray-600 space-y-2">
              <li>✅ Direct smart contract interaction</li>
              <li>✅ No data tracking or analytics</li>
              <li>✅ Self-hosted infrastructure</li>
              <li>✅ Open source and auditable</li>
            </ul>
          </div>
        </div>

        <footer className="mt-12 text-center text-sm text-gray-500">
          <p>Private Frontend for Aerodrome Finance • Built with Next.js & Wagmi</p>
        </footer>
      </div>
    </div>
  );
}
