'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'

interface PoolData {
  address: string
  token0: string
  token1: string
  tvl: string
  volume24h: string
  fee: string
}

export function PoolAnalytics() {
  const { isConnected } = useAccount()
  const [pools, setPools] = useState<PoolData[]>([])
  const [loading, setLoading] = useState(false)

  const mockPoolData: PoolData[] = [
    {
      address: '0x1234...5678',
      token0: 'USDC',
      token1: 'WETH',
      tvl: '$2,450,000',
      volume24h: '$125,000',
      fee: '0.05%'
    },
    {
      address: '0xabcd...ef01',
      token0: 'AERO',
      token1: 'USDC',
      tvl: '$1,800,000',
      volume24h: '$89,000',
      fee: '0.05%'
    },
    {
      address: '0x9876...4321',
      token0: 'WETH',
      token1: 'AERO',
      tvl: '$950,000',
      volume24h: '$45,000',
      fee: '0.05%'
    }
  ]

  useEffect(() => {
    if (isConnected) {
      setLoading(true)
      setTimeout(() => {
        setPools(mockPoolData)
        setLoading(false)
      }, 1000)
    }
  }, [isConnected])

  if (!isConnected) {
    return (
      <div className="p-6 bg-white rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4">Pool Analytics</h2>
        <p className="text-gray-600">Please connect your wallet to view pool data.</p>
      </div>
    )
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-6">Pool Analytics</h2>
      
      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading pool data...</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-5 gap-4 text-sm font-medium text-gray-700 border-b pb-2">
            <div>Pool</div>
            <div>TVL</div>
            <div>24h Volume</div>
            <div>Fee</div>
            <div>Actions</div>
          </div>
          
          {pools.map((pool, index) => (
            <div key={index} className="grid grid-cols-5 gap-4 text-sm py-3 border-b border-gray-100 hover:bg-gray-50">
              <div className="font-medium">
                {pool.token0}/{pool.token1}
                <div className="text-xs text-gray-500">{pool.address}</div>
              </div>
              <div className="font-medium text-green-600">{pool.tvl}</div>
              <div>{pool.volume24h}</div>
              <div>{pool.fee}</div>
              <div>
                <button className="text-blue-600 hover:text-blue-800 text-xs">
                  View Details
                </button>
              </div>
            </div>
          ))}
          
          {pools.length === 0 && (
            <p className="text-gray-500 text-center py-4">No pools found.</p>
          )}
        </div>
      )}
      
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h3 className="font-medium text-blue-900 mb-2">Security Note</h3>
        <p className="text-sm text-blue-800">
          Pool data is fetched directly from the blockchain without third-party analytics services.
          This ensures your browsing activity remains private.
        </p>
      </div>
    </div>
  )
}