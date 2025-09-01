'use client'

import { useState, useMemo } from 'react'
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from 'wagmi'
import { parseEther, formatEther, Address } from 'viem'
import { AERODROME_CONTRACTS, VOTER_ABI, VOTING_ESCROW_ABI, FACTORY_ABI } from '@/lib/contracts'
import { BASE_TOKENS, Token, findTokenByAddress } from '@/lib/tokens'
import { formatTokenBalance } from '@/lib/formatting'

interface PoolVote {
  poolAddress: Address
  tokenA: Token
  tokenB: Token
  weight: string
  currentVotes: bigint
}

export function GaugeVoting() {
  const { address, isConnected } = useAccount()
  const [tokenId, setTokenId] = useState<string>('')
  const [votes, setVotes] = useState<PoolVote[]>([])
  const [newVote, setNewVote] = useState({ tokenA: BASE_TOKENS[0], tokenB: BASE_TOKENS[1], weight: '' })

  const { writeContract, data: hash, error, isPending } = useWriteContract()
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  // Read veAERO balance for the token ID
  const { data: veBalance } = useReadContract({
    address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
    abi: VOTING_ESCROW_ABI,
    functionName: 'balanceOf',
    args: tokenId ? [address as Address] : undefined,
  })

  // Get pool address for the new vote pair
  const { data: newVotePoolAddress } = useReadContract({
    address: AERODROME_CONTRACTS.POOL_FACTORY as Address,
    abi: FACTORY_ABI,
    functionName: 'getPool',
    args: [newVote.tokenA.address, newVote.tokenB.address, false], // assuming volatile pool
  })

  const totalWeight = useMemo(() => {
    return votes.reduce((sum, vote) => sum + parseFloat(vote.weight || '0'), 0)
  }, [votes])

  const addVote = () => {
    if (!newVotePoolAddress || !newVote.weight) return

    const poolVote: PoolVote = {
      poolAddress: newVotePoolAddress,
      tokenA: newVote.tokenA,
      tokenB: newVote.tokenB,
      weight: newVote.weight,
      currentVotes: 0n
    }

    setVotes(prev => [...prev, poolVote])
    setNewVote({ tokenA: BASE_TOKENS[0], tokenB: BASE_TOKENS[1], weight: '' })
  }

  const removeVote = (index: number) => {
    setVotes(prev => prev.filter((_, i) => i !== index))
  }

  const updateVoteWeight = (index: number, weight: string) => {
    setVotes(prev => prev.map((vote, i) => 
      i === index ? { ...vote, weight } : vote
    ))
  }

  const handleVote = async () => {
    if (!address || !tokenId || votes.length === 0) return

    try {
      const pools = votes.map(vote => vote.poolAddress)
      const weights = votes.map(vote => parseEther(vote.weight || '0'))

      writeContract({
        address: AERODROME_CONTRACTS.VOTER as Address,
        abi: VOTER_ABI,
        functionName: 'vote',
        args: [BigInt(tokenId), pools, weights],
      })
    } catch (error) {
      console.error('Voting error:', error)
    }
  }

  if (!isConnected) {
    return (
      <div className="p-6 bg-white rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4">Gauge Voting</h2>
        <p className="text-gray-600">Please connect your wallet to vote for gauges.</p>
      </div>
    )
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-4xl mx-auto">
      <h2 className="text-xl font-semibold mb-6">Vote for Gauges</h2>
      
      <div className="bg-blue-50 p-4 rounded-lg mb-6">
        <p className="text-sm text-blue-700">
          <strong>Gauge Voting:</strong> Direct AERO emissions to specific pools by voting with your veAERO. 
          Your voting power determines how much AERO rewards each pool receives.
        </p>
      </div>

      {/* veAERO Token ID Input */}
      <div className="bg-gray-50 p-4 rounded-lg mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          veAERO Token ID
        </label>
        <div className="flex gap-2">
          <input
            type="number"
            value={tokenId}
            onChange={(e) => setTokenId(e.target.value)}
            placeholder="Enter your veAERO token ID"
            className="flex-1 p-2 border rounded-md"
          />
        </div>
        {veBalance !== undefined && (
          <p className="text-sm text-gray-600 mt-1">
            Voting Power: {formatTokenBalance(veBalance, 18)} veAERO
          </p>
        )}
      </div>

      {/* Add New Vote */}
      <div className="border rounded-lg p-4 mb-6">
        <h3 className="text-lg font-medium mb-4">Add Pool to Vote</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Token A</label>
            <select
              value={newVote.tokenA.address}
              onChange={(e) => {
                const token = findTokenByAddress(e.target.value)
                if (token) setNewVote(prev => ({ ...prev, tokenA: token }))
              }}
              className="w-full p-2 border rounded-md"
            >
              {BASE_TOKENS.map(token => (
                <option key={token.address} value={token.address}>{token.symbol}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Token B</label>
            <select
              value={newVote.tokenB.address}
              onChange={(e) => {
                const token = findTokenByAddress(e.target.value)
                if (token) setNewVote(prev => ({ ...prev, tokenB: token }))
              }}
              className="w-full p-2 border rounded-md"
            >
              {BASE_TOKENS.map(token => (
                <option key={token.address} value={token.address}>{token.symbol}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Weight (%)</label>
            <input
              type="number"
              value={newVote.weight}
              onChange={(e) => setNewVote(prev => ({ ...prev, weight: e.target.value }))}
              placeholder="0-100"
              min="0"
              max="100"
              className="w-full p-2 border rounded-md"
            />
          </div>
          
          <div className="flex items-end">
            <button
              onClick={addVote}
              disabled={!newVotePoolAddress || !newVote.weight || newVote.tokenA.address === newVote.tokenB.address}
              className="w-full py-2 px-4 bg-blue-500 text-white rounded-md font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add Vote
            </button>
          </div>
        </div>
      </div>

      {/* Current Votes */}
      {votes.length > 0 && (
        <div className="border rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium">Your Votes</h3>
            <p className="text-sm text-gray-600">
              Total Weight: {totalWeight.toFixed(1)}%
              {totalWeight > 100 && <span className="text-red-500 ml-2">⚠️ Exceeds 100%</span>}
            </p>
          </div>
          
          <div className="space-y-3">
            {votes.map((vote, index) => (
              <div key={index} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <p className="font-medium text-sm">
                    {vote.tokenA.symbol} / {vote.tokenB.symbol}
                  </p>
                  <p className="text-xs text-gray-500">{vote.poolAddress}</p>
                </div>
                
                <div className="w-24">
                  <input
                    type="number"
                    value={vote.weight}
                    onChange={(e) => updateVoteWeight(index, e.target.value)}
                    placeholder="Weight"
                    min="0"
                    max="100"
                    className="w-full p-1 border rounded text-sm"
                  />
                </div>
                
                <div className="text-sm text-gray-600">
                  {vote.weight}%
                </div>
                
                <button
                  onClick={() => removeVote(index)}
                  className="text-red-500 hover:text-red-700 text-sm font-medium"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Vote Button */}
      <div className="flex justify-center">
        <button
          onClick={handleVote}
          disabled={isPending || isConfirming || votes.length === 0 || !tokenId || totalWeight > 100}
          className="px-8 py-3 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isPending || isConfirming ? 'Voting...' : `Vote for ${votes.length} Pool${votes.length !== 1 ? 's' : ''}`}
        </button>
      </div>

      {/* Transaction Status */}
      {hash && (
        <div className="mt-6 p-3 bg-gray-50 rounded-lg">
          <p className="text-sm">
            {isConfirming ? 'Confirming transaction...' : isConfirmed ? 'Votes submitted successfully!' : 'Transaction pending...'}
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
        <h3 className="text-sm font-medium text-yellow-800 mb-2">Voting Guide:</h3>
        <ul className="text-xs text-yellow-700 space-y-1">
          <li>• You need veAERO (locked AERO) to vote for gauges</li>
          <li>• Voting power is proportional to your veAERO balance and lock duration</li>
          <li>• Votes direct AERO emissions to pools - more votes = more rewards</li>
          <li>• You can change your votes once per epoch (1 week)</li>
          <li>• Voting for pools you provide liquidity to maximizes your returns</li>
        </ul>
      </div>
    </div>
  )
}