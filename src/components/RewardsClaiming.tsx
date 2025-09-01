'use client'

import { useState } from 'react'
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from 'wagmi'
import { parseEther, formatEther, Address } from 'viem'
import { AERODROME_CONTRACTS, VOTER_ABI, GAUGE_ABI, BRIBE_ABI, ERC20_ABI } from '@/lib/contracts'
import { BASE_TOKENS, Token, findTokenByAddress } from '@/lib/tokens'
import { formatTokenBalance } from '@/lib/formatting'

interface GaugeData {
  address: Address
  poolAddress: Address
  earned: bigint
  staked: bigint
}

interface BribeData {
  address: Address
  poolAddress: Address
  tokenId: bigint
  rewards: { token: Address, amount: bigint }[]
}

export function RewardsClaiming() {
  const { address, isConnected } = useAccount()
  const [gauges, setGauges] = useState<GaugeData[]>([])
  const [bribes, setBribes] = useState<BribeData[]>([])
  const [selectedGauges, setSelectedGauges] = useState<Address[]>([])
  const [selectedBribes, setSelectedBribes] = useState<Address[]>([])
  const [activeTab, setActiveTab] = useState<'gauge' | 'bribe'>('gauge')
  const [tokenId, setTokenId] = useState<string>('')

  const { writeContract, data: hash, error, isPending } = useWriteContract()
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  const handleClaimGaugeRewards = async () => {
    if (!address || selectedGauges.length === 0) return

    try {
      writeContract({
        address: AERODROME_CONTRACTS.VOTER as Address,
        abi: VOTER_ABI,
        functionName: 'claimRewards',
        args: [selectedGauges],
      })
    } catch (error) {
      console.error('Claim gauge rewards error:', error)
    }
  }

  const handleClaimBribeRewards = async () => {
    if (!address || selectedBribes.length === 0 || !tokenId) return

    try {
      // For each bribe, claim all available reward tokens
      const bribeTokens = selectedBribes.map(() => 
        BASE_TOKENS.map(token => token.address)
      )

      writeContract({
        address: AERODROME_CONTRACTS.VOTER as Address,
        abi: VOTER_ABI,
        functionName: 'claimBribes',
        args: [selectedBribes, bribeTokens],
      })
    } catch (error) {
      console.error('Claim bribe rewards error:', error)
    }
  }

  const toggleGaugeSelection = (gauge: Address) => {
    setSelectedGauges(prev => 
      prev.includes(gauge) 
        ? prev.filter(g => g !== gauge)
        : [...prev, gauge]
    )
  }

  const toggleBribeSelection = (bribe: Address) => {
    setSelectedBribes(prev => 
      prev.includes(bribe) 
        ? prev.filter(b => b !== bribe)
        : [...prev, bribe]
    )
  }

  if (!isConnected) {
    return (
      <div className="p-6 bg-white rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4">Rewards Claiming</h2>
        <p className="text-gray-600">Please connect your wallet to claim rewards.</p>
      </div>
    )
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-4xl mx-auto">
      <h2 className="text-xl font-semibold mb-6">Claim Rewards</h2>
      
      {/* Tabs */}
      <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
        <button
          onClick={() => setActiveTab('gauge')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'gauge' 
              ? 'bg-white text-blue-600 shadow-sm' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Gauge Rewards
        </button>
        <button
          onClick={() => setActiveTab('bribe')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'bribe' 
              ? 'bg-white text-blue-600 shadow-sm' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Bribe Rewards
        </button>
      </div>

      {activeTab === 'gauge' && (
        <div className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>Gauge Rewards:</strong> Earn AERO tokens by providing liquidity to pools and staking your LP tokens in gauges.
            </p>
          </div>

          {gauges.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">No gauge positions found.</p>
              <p className="text-sm text-gray-500">
                Add liquidity to pools and stake in gauges to earn rewards.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {gauges.map((gauge, index) => (
                  <div key={gauge.address} className="border rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          checked={selectedGauges.includes(gauge.address)}
                          onChange={() => toggleGaugeSelection(gauge.address)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <div>
                          <p className="font-medium text-sm">Gauge #{index + 1}</p>
                          <p className="text-xs text-gray-500">{gauge.address}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-green-600">
                          {formatTokenBalance(gauge.earned, 18)} AERO
                        </p>
                        <p className="text-xs text-gray-500">
                          Staked: {formatTokenBalance(gauge.staked, 18)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-4">
                <p className="text-sm text-gray-600">
                  {selectedGauges.length} gauge{selectedGauges.length !== 1 ? 's' : ''} selected
                </p>
                <button
                  onClick={handleClaimGaugeRewards}
                  disabled={isPending || isConfirming || selectedGauges.length === 0}
                  className="px-6 py-2 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isPending || isConfirming ? 'Claiming...' : 'Claim Selected Rewards'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'bribe' && (
        <div className="space-y-4">
          <div className="bg-purple-50 p-4 rounded-lg">
            <p className="text-sm text-purple-700">
              <strong>Bribe Rewards:</strong> Earn tokens from protocols that incentivize votes for their pools.
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              veAERO Token ID (required for bribe claiming)
            </label>
            <input
              type="number"
              value={tokenId}
              onChange={(e) => setTokenId(e.target.value)}
              placeholder="Enter your veAERO token ID"
              className="w-full p-2 border rounded-md"
            />
            <p className="text-xs text-gray-500 mt-1">
              Find your token ID in the veAERO section or on the Aerodrome website
            </p>
          </div>

          {bribes.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">No bribe rewards found.</p>
              <p className="text-sm text-gray-500">
                Vote for gauges to earn bribe rewards from protocols.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {bribes.map((bribe, index) => (
                  <div key={bribe.address} className="border rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          checked={selectedBribes.includes(bribe.address)}
                          onChange={() => toggleBribeSelection(bribe.address)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <div>
                          <p className="font-medium text-sm">Bribe #{index + 1}</p>
                          <p className="text-xs text-gray-500">{bribe.address}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        {bribe.rewards.map((reward, idx) => {
                          const token = findTokenByAddress(reward.token)
                          return (
                            <p key={idx} className="text-sm font-medium text-purple-600">
                              {formatTokenBalance(reward.amount, token?.decimals || 18)} {token?.symbol || 'Unknown'}
                            </p>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-4">
                <p className="text-sm text-gray-600">
                  {selectedBribes.length} bribe{selectedBribes.length !== 1 ? 's' : ''} selected
                </p>
                <button
                  onClick={handleClaimBribeRewards}
                  disabled={isPending || isConfirming || selectedBribes.length === 0 || !tokenId}
                  className="px-6 py-2 bg-purple-500 text-white rounded-lg font-medium hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isPending || isConfirming ? 'Claiming...' : 'Claim Selected Bribes'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Transaction Status */}
      {hash && (
        <div className="mt-6 p-3 bg-gray-50 rounded-lg">
          <p className="text-sm">
            {isConfirming ? 'Confirming transaction...' : isConfirmed ? 'Transaction confirmed!' : 'Transaction pending...'}
          </p>
          <a
            href={`https://basescan.org/tx/${hash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 hover:underline text-sm"
          >
            View on BaseScan
          </a>
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 bg-red-50 rounded-lg">
          <p className="text-sm text-red-600">{error.message}</p>
        </div>
      )}

      {/* Help Section */}
      <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
        <h3 className="text-sm font-medium text-yellow-800 mb-2">How to find rewards:</h3>
        <ul className="text-xs text-yellow-700 space-y-1">
          <li>• Gauge rewards come from staking LP tokens in Aerodrome gauges</li>
          <li>• Bribe rewards come from voting for gauges with your veAERO</li>
          <li>• Check the Aerodrome website to find your gauge positions and veAERO token ID</li>
          <li>• This interface will be enhanced to automatically detect your positions</li>
        </ul>
      </div>
    </div>
  )
}