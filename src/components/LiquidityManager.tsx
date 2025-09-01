'use client'

import { useState } from 'react'
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseEther, formatEther, formatUnits, Address } from 'viem'
import { AERODROME_CONTRACTS, ROUTER_ABI, ERC20_ABI } from '@/lib/contracts'
import { BASE_TOKENS, Token, findTokenByAddress } from '@/lib/tokens'
import { formatTokenBalance } from '@/lib/formatting'

export function LiquidityManager() {
  const { address, isConnected } = useAccount()
  const [tokenA, setTokenA] = useState<Token>(BASE_TOKENS[0])
  const [tokenB, setTokenB] = useState<Token>(BASE_TOKENS[1])
  const [amountA, setAmountA] = useState('')
  const [amountB, setAmountB] = useState('')
  const [activeTab, setActiveTab] = useState<'add' | 'remove'>('add')

  const { writeContract, data: hash, error, isPending } = useWriteContract()
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  // Read token balances
  const { data: balanceA } = useReadContract({
    address: tokenA.address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
  })

  const { data: balanceB } = useReadContract({
    address: tokenB.address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
  })

  const handleAddLiquidity = async () => {
    if (!address || !amountA || !amountB) return

    try {
      const deadline = Math.floor(Date.now() / 1000) + 1200 // 20 minutes
      const amountADesired = parseEther(amountA)
      const amountBDesired = parseEther(amountB)
      
      // 5% slippage tolerance
      const amountAMin = amountADesired * 95n / 100n
      const amountBMin = amountBDesired * 95n / 100n

      writeContract({
        address: AERODROME_CONTRACTS.ROUTER as Address,
        abi: ROUTER_ABI,
        functionName: 'addLiquidity',
        args: [
          tokenA.address,
          tokenB.address,
          amountADesired,
          amountBDesired,
          amountAMin,
          amountBMin,
          address,
          BigInt(deadline)
        ],
      })
    } catch (error) {
      console.error('Add liquidity error:', error)
    }
  }

  const handleApproveToken = async (token: Token, amount: string) => {
    if (!address || !amount) return

    try {
      writeContract({
        address: token.address,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [AERODROME_CONTRACTS.ROUTER as Address, parseEther(amount)],
      })
    } catch (error) {
      console.error('Approval error:', error)
    }
  }

  if (!isConnected) {
    return (
      <div className="p-6 bg-white rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4">Liquidity Manager</h2>
        <p className="text-gray-600">Please connect your wallet to manage liquidity.</p>
      </div>
    )
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-md mx-auto">
      <h2 className="text-xl font-semibold mb-6">Manage Liquidity</h2>
      
      {/* Tabs */}
      <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
        <button
          onClick={() => setActiveTab('add')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'add' 
              ? 'bg-white text-blue-600 shadow-sm' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Add Liquidity
        </button>
        <button
          onClick={() => setActiveTab('remove')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'remove' 
              ? 'bg-white text-blue-600 shadow-sm' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Remove Liquidity
        </button>
      </div>

      {activeTab === 'add' && (
        <div className="space-y-4">
          {/* Token A Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">First Token</label>
            <div className="flex gap-2">
              <select
                value={tokenA.address}
                onChange={(e) => {
                  const token = findTokenByAddress(e.target.value)
                  if (token) setTokenA(token)
                }}
                className="flex-1 p-2 border rounded-md"
              >
                {BASE_TOKENS.map(token => (
                  <option key={token.address} value={token.address}>{token.symbol}</option>
                ))}
              </select>
              <input
                type="number"
                value={amountA}
                onChange={(e) => setAmountA(e.target.value)}
                placeholder="0.0"
                className="flex-1 p-2 border rounded-md text-right"
              />
            </div>
            <div className="flex justify-between items-center mt-1">
              {balanceA !== undefined ? (
                <p className="text-sm text-gray-700 font-medium">
                  Balance: {formatTokenBalance(balanceA, tokenA.decimals)} {tokenA.symbol}
                </p>
              ) : (
                <p className="text-sm text-gray-400">Loading balance...</p>
              )}
              {balanceA && (
                <button
                  onClick={() => setAmountA(formatUnits(balanceA, tokenA.decimals))}
                  className="text-sm text-blue-500 hover:text-blue-700 font-medium"
                >
                  Max
                </button>
              )}
            </div>
          </div>

          {/* Token B Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Second Token</label>
            <div className="flex gap-2">
              <select
                value={tokenB.address}
                onChange={(e) => {
                  const token = findTokenByAddress(e.target.value)
                  if (token) setTokenB(token)
                }}
                className="flex-1 p-2 border rounded-md"
              >
                {BASE_TOKENS.map(token => (
                  <option key={token.address} value={token.address}>{token.symbol}</option>
                ))}
              </select>
              <input
                type="number"
                value={amountB}
                onChange={(e) => setAmountB(e.target.value)}
                placeholder="0.0"
                className="flex-1 p-2 border rounded-md text-right"
              />
            </div>
            <div className="flex justify-between items-center mt-1">
              {balanceB !== undefined ? (
                <p className="text-sm text-gray-700 font-medium">
                  Balance: {formatTokenBalance(balanceB, tokenB.decimals)} {tokenB.symbol}
                </p>
              ) : (
                <p className="text-sm text-gray-400">Loading balance...</p>
              )}
              {balanceB && (
                <button
                  onClick={() => setAmountB(formatUnits(balanceB, tokenB.decimals))}
                  className="text-sm text-blue-500 hover:text-blue-700 font-medium"
                >
                  Max
                </button>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 pt-4">
            <button
              onClick={() => handleApproveToken(tokenA, amountA)}
              disabled={isPending || isConfirming || !amountA}
              className="w-full py-3 px-4 bg-yellow-500 text-white rounded-lg font-medium hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Approve {tokenA.symbol}
            </button>
            
            <button
              onClick={() => handleApproveToken(tokenB, amountB)}
              disabled={isPending || isConfirming || !amountB}
              className="w-full py-3 px-4 bg-yellow-500 text-white rounded-lg font-medium hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Approve {tokenB.symbol}
            </button>

            <button
              onClick={handleAddLiquidity}
              disabled={isPending || isConfirming || !amountA || !amountB}
              className="w-full py-3 px-4 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isPending || isConfirming ? 'Adding Liquidity...' : 'Add Liquidity'}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'remove' && (
        <div className="text-center py-8">
          <p className="text-gray-600">Remove liquidity functionality coming soon...</p>
          <p className="text-sm text-gray-500 mt-2">
            This feature requires LP token contract interaction.
          </p>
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
    </div>
  )
}