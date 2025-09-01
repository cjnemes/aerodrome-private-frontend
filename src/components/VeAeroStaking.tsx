'use client'

import { useState, useMemo, useEffect } from 'react'
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract, useConfig } from 'wagmi'
import { readContract } from '@wagmi/core'
import { parseEther, formatEther, formatUnits, Address } from 'viem'
import { AERODROME_CONTRACTS, VOTING_ESCROW_ABI, ERC20_ABI } from '@/lib/contracts'
import { BASE_TOKENS, findTokenBySymbol } from '@/lib/tokens'
import { formatTokenBalance } from '@/lib/formatting'

interface VeNFT {
  tokenId: string
  amount: bigint
  unlockTime: number
  isExpired: boolean
}

export function VeAeroStaking() {
  const { address, isConnected } = useAccount()
  const config = useConfig()
  const [activeTab, setActiveTab] = useState<'create' | 'increase' | 'extend' | 'withdraw'>('create')
  const [amount, setAmount] = useState('')
  const [lockDuration, setLockDuration] = useState('1') // in years
  const [tokenId, setTokenId] = useState('')
  const [unlockTime, setUnlockTime] = useState('')
  const [userVeNFTs, setUserVeNFTs] = useState<VeNFT[]>([])
  const [loadingNFTs, setLoadingNFTs] = useState(false)

  const { writeContract, data: hash, error, isPending } = useWriteContract()
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  const aeroToken = findTokenBySymbol('AERO')!

  // Read AERO balance
  const { data: aeroBalance } = useReadContract({
    address: aeroToken.address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
  })

  // Read AERO allowance for voting escrow
  const { data: aeroAllowance, refetch: refetchAllowance } = useReadContract({
    address: aeroToken.address,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: address ? [address, AERODROME_CONTRACTS.VOTING_ESCROW as Address] : undefined,
  })

  // Read veAERO balance
  const { data: veAeroBalance } = useReadContract({
    address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
    abi: VOTING_ESCROW_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
  })

  // Read lock info for specific token ID
  const { data: lockInfo } = useReadContract({
    address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
    abi: VOTING_ESCROW_ABI,
    functionName: 'locked',
    args: tokenId ? [BigInt(tokenId)] : undefined,
  })

  const needsApproval = useMemo(() => {
    if (aeroAllowance === undefined || !amount) return false
    const amountParsed = parseEther(amount)
    return aeroAllowance < amountParsed
  }, [aeroAllowance, amount])

  const amountParsed = useMemo(() => {
    if (!amount) return 0n
    try {
      return parseEther(amount)
    } catch {
      return 0n
    }
  }, [amount])

  const lockDurationSeconds = useMemo(() => {
    const years = parseFloat(lockDuration)
    return Math.floor(years * 365.25 * 24 * 60 * 60) // Convert years to seconds
  }, [lockDuration])

  const minUnlockTime = useMemo(() => {
    // Minimum lock is 7 days (1 week)
    return Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60)
  }, [])

  const unlockTimestamp = useMemo(() => {
    if (!unlockTime) return 0
    return Math.floor(new Date(unlockTime).getTime() / 1000)
  }, [unlockTime])

  const handleApprove = async () => {
    if (!address || !amount) return

    try {
      writeContract({
        address: aeroToken.address,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [AERODROME_CONTRACTS.VOTING_ESCROW as Address, parseEther(amount)],
      })
    } catch (error) {
      console.error('Approval error:', error)
    }
  }

  const handleCreateLock = async () => {
    if (!address || !amount || !lockDuration) return

    try {
      writeContract({
        address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
        abi: VOTING_ESCROW_ABI,
        functionName: 'createLock',
        args: [parseEther(amount), BigInt(lockDurationSeconds)],
      })
    } catch (error) {
      console.error('Create lock error:', error)
    }
  }

  const handleIncreaseAmount = async () => {
    if (!address || !amount || !tokenId) return

    try {
      writeContract({
        address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
        abi: VOTING_ESCROW_ABI,
        functionName: 'increaseAmount',
        args: [BigInt(tokenId), parseEther(amount)],
      })
    } catch (error) {
      console.error('Increase amount error:', error)
    }
  }

  const handleExtendLock = async () => {
    if (!address || !unlockTime || !tokenId) return

    try {
      // Convert the new unlock time to a duration from now
      const currentTime = Math.floor(Date.now() / 1000)
      const extensionDuration = unlockTimestamp - currentTime

      writeContract({
        address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
        abi: VOTING_ESCROW_ABI,
        functionName: 'increaseUnlockTime',
        args: [BigInt(tokenId), BigInt(extensionDuration)],
      })
    } catch (error) {
      console.error('Extend lock error:', error)
    }
  }

  const handleWithdraw = async () => {
    if (!address) return

    try {
      writeContract({
        address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
        abi: VOTING_ESCROW_ABI,
        functionName: 'withdraw',
        args: [],
      })
    } catch (error) {
      console.error('Withdraw error:', error)
    }
  }

  // Refetch allowance after transaction is confirmed
  useEffect(() => {
    if (isConfirmed) {
      setTimeout(() => {
        refetchAllowance()
        fetchUserVeNFTs() // Also refetch NFTs after creating new locks
      }, 1000)
    }
  }, [isConfirmed, refetchAllowance])

  // Enhanced NFT fetching using Alchemy API first, then fallback
  const fetchUserVeNFTs = async () => {
    if (!address || !isConnected) return

    try {
      setLoadingNFTs(true)
      console.log('🔍 Fetching veNFTs for address:', address)
      
      // First try Alchemy API
      const alchemyApiKey = process.env.NEXT_PUBLIC_ALCHEMY_API_KEY
      if (alchemyApiKey) {
        console.log('🚀 Using Alchemy API for NFT detection')
        await fetchVeNFTsWithAlchemy()
        return
      }

      // Fallback to direct scanning
      console.log('🔍 No Alchemy API key, using direct scanning')
      await fetchVeNFTsDirectly()
    } catch (error) {
      console.error('❌ Error fetching veNFTs:', error)
      setUserVeNFTs([])
    } finally {
      setLoadingNFTs(false)
    }
  }

  // Fetch NFTs using Alchemy API
  const fetchVeNFTsWithAlchemy = async () => {
    const alchemyApiKey = process.env.NEXT_PUBLIC_ALCHEMY_API_KEY
    if (!alchemyApiKey || !address) return

    try {
      const params = new URLSearchParams({
        owner: address,
        'contractAddresses[]': AERODROME_CONTRACTS.VOTING_ESCROW,
        withMetadata: 'false',
        pageSize: '100'
      })
      
      const response = await fetch(`https://base-mainnet.g.alchemy.com/nft/v3/${alchemyApiKey}/getNFTsForOwner?${params.toString()}`)
      
      if (response.ok) {
        const data = await response.json()
        console.log(`✨ Found ${data.ownedNfts?.length || 0} NFTs via Alchemy`)
        
        if (data.ownedNfts && data.ownedNfts.length > 0) {
          const veNFTs: VeNFT[] = []
          
          for (const nft of data.ownedNfts) {
            const tokenId = parseInt(nft.tokenId, 16).toString()
            
            try {
              // Get lock information
              const lockResult = await readContract(config, {
                address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
                abi: VOTING_ESCROW_ABI,
                functionName: 'locked',
                args: [BigInt(tokenId)],
              })

              if (lockResult && Array.isArray(lockResult) && lockResult.length >= 2) {
                const [amountRaw, endRaw] = lockResult
                const amount = typeof amountRaw === 'bigint' ? amountRaw : BigInt(amountRaw.toString())
                const unlockTime = Number(endRaw)
                const currentTime = Math.floor(Date.now() / 1000)
                
                veNFTs.push({
                  tokenId,
                  amount,
                  unlockTime,
                  isExpired: unlockTime <= currentTime
                })
                
                console.log(`✅ Added NFT ${tokenId}: ${formatTokenBalance(amount, 18)} AERO`)
              }
            } catch (error) {
              console.error(`❌ Error processing token ${tokenId}:`, error)
            }
          }
          
          veNFTs.sort((a, b) => parseInt(b.tokenId) - parseInt(a.tokenId))
          setUserVeNFTs(veNFTs)
          return
        }
      }
    } catch (error) {
      console.error('❌ Alchemy API failed:', error)
    }
    
    // Fallback to direct scanning
    await fetchVeNFTsDirectly()
  }

  // Direct scanning fallback (limited scope to avoid rate limits)
  const fetchVeNFTsDirectly = async () => {
    if (!address) return

    try {
      // Get balance first
      const numTokens = await readContract(config, {
        address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
        abi: VOTING_ESCROW_ABI,
        functionName: 'balanceOf',
        args: [address],
      })
      
      console.log(`👛 User has ${numTokens.toString()} veNFTs`)
      
      if (numTokens === 0n) {
        setUserVeNFTs([])
        return
      }

      // For direct scanning, check recent token IDs (limited to avoid rate limits)
      const veNFTs: VeNFT[] = []
      const recentTokenIds = []
      
      // Check recent range (last 5000 tokens from a high point)
      const startId = 560000
      const endId = startId + 5000
      
      for (let i = endId; i >= startId && veNFTs.length < Number(numTokens); i -= 100) {
        recentTokenIds.push(i)
        if (recentTokenIds.length >= 50) break // Limit checks to 50 to avoid timeout
      }
      
      console.log(`🔍 Checking ${recentTokenIds.length} recent token IDs`)
      
      for (const tokenId of recentTokenIds) {
        try {
          // Check ownership
          const ownerResult = await readContract(config, {
            address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
            abi: VOTING_ESCROW_ABI,
            functionName: 'ownerOf',
            args: [BigInt(tokenId)],
          })

          if (ownerResult && ownerResult.toLowerCase() === address.toLowerCase()) {
            // Get lock info
            const lockResult = await readContract(config, {
              address: AERODROME_CONTRACTS.VOTING_ESCROW as Address,
              abi: VOTING_ESCROW_ABI,
              functionName: 'locked',
              args: [BigInt(tokenId)],
            })

            if (lockResult && Array.isArray(lockResult) && lockResult.length >= 2) {
              const [amount, end] = lockResult
              const unlockTime = Number(end)
              const currentTime = Math.floor(Date.now() / 1000)
              
              veNFTs.push({
                tokenId: tokenId.toString(),
                amount: BigInt(amount.toString()),
                unlockTime,
                isExpired: unlockTime <= currentTime
              })
              
              console.log(`✅ Found NFT ${tokenId}`)
            }
          }
        } catch (error) {
          // Token doesn't exist or access denied, continue
          continue
        }
        
        // Small delay to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 50))
      }
      
      veNFTs.sort((a, b) => parseInt(b.tokenId) - parseInt(a.tokenId))
      setUserVeNFTs(veNFTs)
      
      if (veNFTs.length === 0 && Number(numTokens) > 0) {
        console.log('⚠️ No NFTs found in recent range, but user has NFTs. May need broader search.')
      }
    } catch (error) {
      console.error('❌ Direct scanning failed:', error)
      setUserVeNFTs([])
    }
  }

  // Fetch user's veNFTs on mount and when address changes
  useEffect(() => {
    if (address && isConnected) {
      fetchUserVeNFTs()
    }
  }, [address, isConnected, veAeroBalance])

  if (!isConnected) {
    return (
      <div className="p-6 bg-white rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4">veAERO Staking</h2>
        <p className="text-gray-600">Please connect your wallet to stake AERO for veAERO.</p>
      </div>
    )
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-4xl mx-auto">
      <h2 className="text-xl font-semibold mb-6">veAERO Staking</h2>
      
      <div className="bg-blue-50 p-4 rounded-lg mb-6">
        <p className="text-sm text-blue-700">
          <strong>veAERO:</strong> Lock AERO tokens to receive veAERO (voting-escrowed AERO). 
          Longer locks give more voting power and higher rewards. veAERO is required for gauge voting and earning bribes.
        </p>
      </div>

      {/* Balance Display */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-50 p-4 rounded-lg">
          <p className="text-sm text-gray-600 mb-1">AERO Balance</p>
          <p className="text-lg font-semibold">
            {aeroBalance !== undefined 
              ? `${formatTokenBalance(aeroBalance, 18)} AERO`
              : 'Loading...'
            }
          </p>
        </div>
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex justify-between items-center mb-2">
            <p className="text-sm text-gray-600">veAERO Balance</p>
            <button
              onClick={fetchUserVeNFTs}
              disabled={loadingNFTs}
              className="text-xs text-blue-500 hover:text-blue-700 disabled:opacity-50"
            >
              {loadingNFTs ? 'Loading...' : '↻ Refresh NFTs'}
            </button>
          </div>
          <p className="text-lg font-semibold">
            {veAeroBalance !== undefined 
              ? `${formatTokenBalance(veAeroBalance, 18)} veAERO`
              : 'Loading...'
            }
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
        {[
          { key: 'create', label: 'Create Lock' },
          { key: 'increase', label: 'Increase Amount' },
          { key: 'extend', label: 'Extend Lock' },
          { key: 'withdraw', label: 'Withdraw' }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? 'bg-white text-blue-600 shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Debug Section - Show approval status */}
      {activeTab === 'create' && amount && (
        <div className="bg-gray-50 p-3 rounded-lg mb-4">
          <h3 className="text-sm font-medium text-gray-700 mb-2">Debug Info:</h3>
          <div className="text-xs text-gray-600 space-y-1">
            <p>Amount to lock: {amount} AERO</p>
            <p>Amount parsed: {amountParsed.toString()} wei</p>
            <p>Current allowance: {aeroAllowance?.toString() || 'Loading...'} wei</p>
            <p>Needs approval: {needsApproval ? 'true' : 'false'}</p>
            <p>VotingEscrow contract: {AERODROME_CONTRACTS.VOTING_ESCROW}</p>
          </div>
        </div>
      )}

      {/* Create Lock Tab */}
      {activeTab === 'create' && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">AERO Amount</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.0"
                className="flex-1 p-2 border rounded-md"
              />
              {aeroBalance && (
                <button
                  onClick={() => setAmount(formatUnits(aeroBalance, 18))}
                  className="px-3 py-2 text-sm text-blue-500 hover:text-blue-700 font-medium"
                >
                  Max
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Lock Duration (Years)</label>
            <select
              value={lockDuration}
              onChange={(e) => setLockDuration(e.target.value)}
              className="w-full p-2 border rounded-md"
            >
              <option value="0.019">1 week (minimum)</option>
              <option value="0.25">3 months</option>
              <option value="0.5">6 months</option>
              <option value="1">1 year</option>
              <option value="2">2 years</option>
              <option value="3">3 years</option>
              <option value="4">4 years (Maximum)</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Longer locks provide more voting power and rewards
            </p>
          </div>

          <div className="space-y-3 pt-4">
            {needsApproval && (
              <button
                onClick={handleApprove}
                disabled={isPending || isConfirming || !amount}
                className="w-full py-3 px-4 bg-yellow-500 text-white rounded-lg font-medium hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Approve AERO
              </button>
            )}
            
            <button
              onClick={handleCreateLock}
              disabled={isPending || isConfirming || !amount || !lockDuration || needsApproval}
              className="w-full py-3 px-4 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isPending || isConfirming ? 'Creating Lock...' : 'Create veAERO Lock'}
            </button>
          </div>
        </div>
      )}

      {/* Increase Amount Tab */}
      {activeTab === 'increase' && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select veAERO NFT</label>
            {loadingNFTs ? (
              <div className="p-3 bg-blue-50 rounded-md text-center">
                <p className="text-sm text-blue-600">Loading your veAERO NFTs...</p>
              </div>
            ) : userVeNFTs.length > 0 ? (
              <select
                value={tokenId}
                onChange={(e) => setTokenId(e.target.value)}
                className="w-full p-2 border rounded-md"
              >
                <option value="">Select a veAERO NFT</option>
                {userVeNFTs.map(nft => (
                  <option key={nft.tokenId} value={nft.tokenId}>
                    Token #{nft.tokenId} - {formatTokenBalance(nft.amount, 18)} AERO 
                    {nft.isExpired ? ' (Expired)' : ` (Expires: ${new Date(nft.unlockTime * 1000).toLocaleDateString()})`}
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-3 bg-gray-50 rounded-md text-center">
                <p className="text-sm text-gray-600">No veAERO NFTs found</p>
                <p className="text-xs text-gray-500 mt-1">Create a lock first to see your NFTs here</p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Additional AERO Amount</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.0"
                className="flex-1 p-2 border rounded-md"
              />
              {aeroBalance && (
                <button
                  onClick={() => setAmount(formatUnits(aeroBalance, 18))}
                  className="px-3 py-2 text-sm text-blue-500 hover:text-blue-700 font-medium"
                >
                  Max
                </button>
              )}
            </div>
          </div>

          {tokenId && userVeNFTs.find(nft => nft.tokenId === tokenId) && (
            <div className="bg-blue-50 p-3 rounded-lg">
              {(() => {
                const selectedNFT = userVeNFTs.find(nft => nft.tokenId === tokenId)!
                return (
                  <>
                    <p className="text-sm text-blue-700">
                      <strong>Selected NFT Details:</strong>
                    </p>
                    <p className="text-sm text-gray-700">
                      Current Lock: {formatTokenBalance(selectedNFT.amount, 18)} AERO
                    </p>
                    <p className="text-sm text-gray-700">
                      Unlock Time: {new Date(selectedNFT.unlockTime * 1000).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-700">
                      Status: {selectedNFT.isExpired ? 'Expired (can withdraw)' : 'Active'}
                    </p>
                  </>
                )
              })()}
            </div>
          )}

          {lockInfo && (
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-sm text-gray-700">
                Current Lock: {formatTokenBalance(BigInt(lockInfo[0]), 18)} AERO
              </p>
              <p className="text-sm text-gray-700">
                Unlock Time: {new Date(Number(lockInfo[1]) * 1000).toLocaleDateString()}
              </p>
            </div>
          )}

          <div className="space-y-3 pt-4">
            {needsApproval && (
              <button
                onClick={handleApprove}
                disabled={isPending || isConfirming || !amount}
                className="w-full py-3 px-4 bg-yellow-500 text-white rounded-lg font-medium hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Approve Additional AERO
              </button>
            )}
            
            <button
              onClick={handleIncreaseAmount}
              disabled={isPending || isConfirming || !amount || !tokenId || needsApproval}
              className="w-full py-3 px-4 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isPending || isConfirming ? 'Increasing Amount...' : 'Increase Lock Amount'}
            </button>
          </div>
        </div>
      )}

      {/* Extend Lock Tab */}
      {activeTab === 'extend' && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select veAERO NFT</label>
            {loadingNFTs ? (
              <div className="p-3 bg-blue-50 rounded-md text-center">
                <p className="text-sm text-blue-600">Loading your veAERO NFTs...</p>
              </div>
            ) : userVeNFTs.length > 0 ? (
              <select
                value={tokenId}
                onChange={(e) => setTokenId(e.target.value)}
                className="w-full p-2 border rounded-md"
              >
                <option value="">Select a veAERO NFT</option>
                {userVeNFTs.map(nft => (
                  <option key={nft.tokenId} value={nft.tokenId}>
                    Token #{nft.tokenId} - {formatTokenBalance(nft.amount, 18)} AERO 
                    {nft.isExpired ? ' (Expired)' : ` (Expires: ${new Date(nft.unlockTime * 1000).toLocaleDateString()})`}
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-3 bg-gray-50 rounded-md text-center">
                <p className="text-sm text-gray-600">No veAERO NFTs found</p>
                <p className="text-xs text-gray-500 mt-1">Create a lock first to see your NFTs here</p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">New Unlock Date</label>
            <input
              type="datetime-local"
              value={unlockTime}
              onChange={(e) => setUnlockTime(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              className="w-full p-2 border rounded-md"
            />
          </div>

          <button
            onClick={handleExtendLock}
            disabled={isPending || isConfirming || !unlockTime || !tokenId}
            className="w-full py-3 px-4 bg-purple-500 text-white rounded-lg font-medium hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isPending || isConfirming ? 'Extending Lock...' : 'Extend Lock Time'}
          </button>
        </div>
      )}

      {/* Withdraw Tab */}
      {activeTab === 'withdraw' && (
        <div className="space-y-4">
          <div className="bg-red-50 p-4 rounded-lg">
            <p className="text-sm text-red-700">
              <strong>Warning:</strong> You can only withdraw after your lock period expires. 
              Withdrawing will burn your veAERO and return your AERO tokens.
            </p>
          </div>

          <button
            onClick={handleWithdraw}
            disabled={isPending || isConfirming}
            className="w-full py-3 px-4 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isPending || isConfirming ? 'Withdrawing...' : 'Withdraw Expired Lock'}
          </button>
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
        <h3 className="text-sm font-medium text-yellow-800 mb-2">veAERO Benefits:</h3>
        <ul className="text-xs text-yellow-700 space-y-1">
          <li>• Vote for gauges to direct AERO emissions to your preferred pools</li>
          <li>• Earn bribes from protocols incentivizing votes</li>
          <li>• Receive a share of trading fees from all pools</li>
          <li>• Longer locks = more voting power and higher rewards</li>
          <li>• Maximum lock period is 4 years for maximum benefits</li>
        </ul>
      </div>
    </div>
  )
}