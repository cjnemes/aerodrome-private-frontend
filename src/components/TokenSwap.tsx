'use client'

import { useState, useEffect, useMemo } from 'react'
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseUnits, formatUnits, Address, zeroAddress } from 'viem'
import { AERODROME_CONTRACTS, ROUTER_ABI, ERC20_ABI, FACTORY_ABI, POOL_ABI } from '@/lib/contracts'
import { BASE_TOKENS, Token, findTokenByAddress } from '@/lib/tokens'
import { SecurityWarnings } from './SecurityAlert'
import { SecurityChecker } from '@/lib/security'
import { formatTokenBalance, formatTokenAmount } from '@/lib/formatting'

export function TokenSwap() {
  const { address, isConnected } = useAccount()
  const [tokenA, setTokenA] = useState<Token>(BASE_TOKENS[0]) // WETH
  const [tokenB, setTokenB] = useState<Token>(BASE_TOKENS[1]) // USDC
  const [amountIn, setAmountIn] = useState('')
  const [slippage, setSlippage] = useState('0.5')
  const [quoteLoading, setQuoteLoading] = useState(false)

  // Read token A balance
  const { data: balanceA } = useReadContract({
    address: tokenA.address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
  })

  // Read token B balance
  const { data: balanceB } = useReadContract({
    address: tokenB.address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
  })

  // Read token A allowance
  const { data: allowanceA, refetch: refetchAllowance } = useReadContract({
    address: tokenA.address,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: address ? [address, AERODROME_CONTRACTS.ROUTER as Address] : undefined,
  })

  // Debug allowance
  useEffect(() => {
    if (allowanceA !== undefined) {
      console.log('Allowance data:', {
        token: tokenA.symbol,
        allowance: allowanceA.toString(),
        formattedAllowance: formatUnits(allowanceA, tokenA.decimals)
      })
    }
  }, [allowanceA, tokenA.symbol, tokenA.decimals])

  // Get pool address for both stable and volatile pairs
  const { data: stablePoolAddress } = useReadContract({
    address: AERODROME_CONTRACTS.POOL_FACTORY as Address,
    abi: FACTORY_ABI,
    functionName: 'getPool',
    args: [tokenA.address, tokenB.address, true], // stable = true
  })

  const { data: volatilePoolAddress } = useReadContract({
    address: AERODROME_CONTRACTS.POOL_FACTORY as Address,
    abi: FACTORY_ABI,
    functionName: 'getPool',
    args: [tokenA.address, tokenB.address, false], // stable = false
  })

  // Determine which pool to use (prefer one that exists)
  const poolAddress = useMemo(() => {
    if (volatilePoolAddress && volatilePoolAddress !== zeroAddress) return volatilePoolAddress
    if (stablePoolAddress && stablePoolAddress !== zeroAddress) return stablePoolAddress
    return null
  }, [volatilePoolAddress, stablePoolAddress])

  const isStablePool = poolAddress === stablePoolAddress

  // Get quote from the pool
  const amountInParsed = useMemo(() => {
    if (!amountIn || isNaN(Number(amountIn))) return 0n
    try {
      return parseUnits(amountIn, tokenA.decimals)
    } catch {
      return 0n
    }
  }, [amountIn, tokenA.decimals])

  const { data: quoteData } = useReadContract({
    address: poolAddress as Address,
    abi: POOL_ABI,
    functionName: 'getAmountOut',
    args: amountInParsed > 0n && poolAddress ? [amountInParsed, tokenA.address] : undefined,
    query: {
      enabled: !!poolAddress && amountInParsed > 0n
    }
  })

  const amountOut = useMemo(() => {
    if (!quoteData) return ''
    return formatUnits(quoteData, tokenB.decimals)
  }, [quoteData, tokenB.decimals])

  // Calculate minimum amount out with slippage
  const minAmountOut = useMemo(() => {
    if (!quoteData || !slippage) return 0n
    const slippageNum = parseFloat(slippage)
    const minAmount = (quoteData * BigInt(Math.floor((100 - slippageNum) * 100))) / 10000n
    return minAmount
  }, [quoteData, slippage])

  const { writeContract, data: hash, error, isPending } = useWriteContract()
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  // Refetch allowance when approval transaction is confirmed
  useEffect(() => {
    if (isConfirmed && hash) {
      console.log('Transaction confirmed, refetching allowance...')
      // Small delay to ensure blockchain state is updated
      setTimeout(() => {
        refetchAllowance()
      }, 1000)
    }
  }, [isConfirmed, hash, refetchAllowance])

  // Check if user has sufficient balance
  const hasSufficientBalance = useMemo(() => {
    if (!balanceA || !amountInParsed) return false
    return balanceA >= amountInParsed
  }, [balanceA, amountInParsed])

  // Check if approval is needed
  const needsApproval = useMemo(() => {
    // If we don't have the allowance data yet or no amount entered, no approval needed
    if (allowanceA === undefined || !amountInParsed || amountInParsed === 0n) return false
    
    // Check if current allowance is less than what we want to spend
    const needsIt = allowanceA < amountInParsed
    
    console.log('Approval check:', {
      allowanceA: allowanceA.toString(),
      amountInParsed: amountInParsed.toString(),
      allowanceUndefined: allowanceA === undefined,
      amountIsZero: amountInParsed === 0n,
      comparison: `${allowanceA} < ${amountInParsed}`,
      needsApproval: needsIt
    })
    
    return needsIt
  }, [allowanceA, amountInParsed])

  // Generate security warnings
  const securityWarnings = useMemo(() => {
    const warnings: Array<{type: 'warning' | 'error' | 'info', title: string, message: string}> = []
    
    if (!hasSufficientBalance && amountIn) {
      warnings.push({
        type: 'error',
        title: 'Insufficient Balance',
        message: `You don't have enough ${tokenA.symbol} to complete this swap.`
      })
    }

    if (!poolAddress && amountIn) {
      warnings.push({
        type: 'error',
        title: 'No Pool Found',
        message: `No liquidity pool exists for ${tokenA.symbol}/${tokenB.symbol} pair.`
      })
    }

    const slippageWarning = SecurityChecker.checkSlippageWarning(slippage)
    if (slippageWarning) {
      warnings.push({
        type: 'warning',
        title: 'High Slippage',
        message: slippageWarning
      })
    }

    const sizeWarning = SecurityChecker.checkTransactionSize(amountIn, tokenA.symbol)
    if (sizeWarning) {
      warnings.push({
        type: 'warning',
        title: 'Large Transaction',
        message: sizeWarning
      })
    }

    return warnings
  }, [hasSufficientBalance, poolAddress, amountIn, tokenA.symbol, tokenB.symbol, slippage])

  const handleSwap = async () => {
    if (!address || !amountInParsed || !quoteData || !poolAddress) return

    try {
      const deadline = Math.floor(Date.now() / 1000) + 1200 // 20 minutes

      // Create proper Aerodrome route
      const routes = [{
        from: tokenA.address,
        to: tokenB.address,
        stable: isStablePool,
        factory: AERODROME_CONTRACTS.POOL_FACTORY
      }]

      writeContract({
        address: AERODROME_CONTRACTS.ROUTER as Address,
        abi: ROUTER_ABI,
        functionName: 'swapExactTokensForTokens',
        args: [amountInParsed, minAmountOut, routes, address, BigInt(deadline)],
      })
    } catch (error) {
      console.error('Swap error:', error)
    }
  }

  const handleApprove = async () => {
    if (!address || !amountInParsed) return

    try {
      // Just approve exactly what the user wants to spend
      // This is the most transparent and user-friendly approach
      const approvalAmount = amountInParsed

      console.log('Approving:', {
        token: tokenA.symbol,
        requestedAmount: amountInParsed.toString(),
        approvingAmount: approvalAmount.toString(),
        formattedApproving: formatUnits(approvalAmount, tokenA.decimals)
      })
      
      writeContract({
        address: tokenA.address,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [AERODROME_CONTRACTS.ROUTER as Address, approvalAmount],
      })
    } catch (error) {
      console.error('Approval error:', error)
    }
  }

  const swapTokens = () => {
    const tempToken = tokenA
    setTokenA(tokenB)
    setTokenB(tempToken)
    setAmountIn('')
  }

  const canSwap = useMemo(() => {
    const result = (
      isConnected &&
      amountIn &&
      amountOut &&
      poolAddress &&
      hasSufficientBalance &&
      !needsApproval &&
      !isPending &&
      !isConfirming
    )
    
    console.log('Swap requirements:', {
      isConnected,
      amountIn,
      amountOut: !!amountOut,
      poolAddress: !!poolAddress,
      hasSufficientBalance,
      needsApproval,
      isPending,
      isConfirming,
      canSwap: result
    })
    
    return result
  }, [isConnected, amountIn, amountOut, poolAddress, hasSufficientBalance, needsApproval, isPending, isConfirming])

  if (!isConnected) {
    return (
      <div className="p-6 bg-white rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-4">Token Swap</h2>
        <p className="text-gray-600">Please connect your wallet to use the swap feature.</p>
      </div>
    )
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-md mx-auto">
      <h2 className="text-xl font-semibold mb-6">Swap Tokens</h2>
      
      {/* From Token */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">From</label>
        <div className="flex gap-2">
          <select
            value={tokenA.address}
            onChange={(e) => {
              const token = findTokenByAddress(e.target.value)
              if (token) {
                setTokenA(token)
                setAmountIn('')
              }
            }}
            className="flex-1 p-2 border rounded-md"
          >
            {BASE_TOKENS.map(token => (
              <option key={token.address} value={token.address}>{token.symbol}</option>
            ))}
          </select>
          <input
            type="number"
            value={amountIn}
            onChange={(e) => setAmountIn(e.target.value)}
            placeholder="0.0"
            className="flex-1 p-2 border rounded-md text-right"
          />
        </div>
        <div className="flex justify-between items-center mt-1">
          <div className="flex items-center gap-2">
            {balanceA !== undefined ? (
              <p className="text-sm text-gray-700 font-medium">
                Balance: {formatTokenBalance(balanceA, tokenA.decimals)} {tokenA.symbol}
              </p>
            ) : (
              <p className="text-sm text-gray-400">Loading balance...</p>
            )}
          </div>
          {balanceA && (
            <button
              onClick={() => setAmountIn(formatUnits(balanceA, tokenA.decimals))}
              className="text-sm text-blue-500 hover:text-blue-700 font-medium"
            >
              Max
            </button>
          )}
        </div>
      </div>

      {/* Swap Direction Button */}
      <div className="flex justify-center mb-4">
        <button
          onClick={swapTokens}
          className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
          disabled={isPending || isConfirming}
        >
          ↕️
        </button>
      </div>

      {/* To Token */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">To (estimated)</label>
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
          <div className="flex-1 p-2 border rounded-md bg-gray-50 text-right">
            {amountOut ? formatTokenAmount(amountOut, tokenB.decimals) : '0.0'}
          </div>
        </div>
        <div className="flex justify-between items-center mt-1">
          <div className="flex items-center gap-2">
            {balanceB !== undefined ? (
              <p className="text-sm text-gray-700 font-medium">
                Balance: {formatTokenBalance(balanceB, tokenB.decimals)} {tokenB.symbol}
              </p>
            ) : (
              <p className="text-sm text-gray-400">Loading balance...</p>
            )}
          </div>
          {poolAddress && (
            <p className="text-xs text-blue-600 font-medium">
              Pool: {isStablePool ? 'Stable' : 'Volatile'}
            </p>
          )}
        </div>
      </div>

      {/* Price Impact & Slippage */}
      <div className="mb-6 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Minimum received:</span>
          <span className="font-medium">
            {minAmountOut ? formatTokenAmount(formatUnits(minAmountOut, tokenB.decimals), tokenB.decimals) : '0'} {tokenB.symbol}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-gray-700">Slippage Tolerance</label>
          <div className="flex gap-1 items-center">
            <input
              type="number"
              value={slippage}
              onChange={(e) => setSlippage(e.target.value)}
              step="0.1"
              min="0.1"
              max="50"
              className="w-16 p-1 border rounded text-center text-sm"
            />
            <span className="text-sm text-gray-600">%</span>
          </div>
        </div>
      </div>

      {/* Debug Info - Remove this later */}
      {process.env.NODE_ENV === 'development' && amountIn && (
        <div className="mb-4 p-3 bg-yellow-50 rounded-lg text-xs">
          <div><strong>Debug Info:</strong></div>
          <div>Amount In: {amountIn}</div>
          <div>Amount Parsed: {amountInParsed.toString()}</div>
          <div>Allowance: {allowanceA?.toString() || 'undefined'}</div>
          <div>Needs Approval: {needsApproval.toString()}</div>
          <div>Has Balance: {hasSufficientBalance.toString()}</div>
          <div>Pool: {poolAddress || 'none'}</div>
        </div>
      )}

      {/* Security Warnings */}
      {securityWarnings.length > 0 && (
        <div className="mb-4">
          <SecurityWarnings warnings={securityWarnings} />
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-3">
        {needsApproval && (
          <button
            onClick={handleApprove}
            disabled={isPending || isConfirming}
            className="w-full py-3 px-4 bg-yellow-500 text-white rounded-lg font-medium hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isPending ? 'Confirming Approval...' : 
             isConfirming ? 'Approval Transaction Pending...' :
             `Approve ${tokenA.symbol}`}
          </button>
        )}

        <button
          onClick={handleSwap}
          disabled={!canSwap}
          className="w-full py-3 px-4 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isPending || isConfirming ? 'Swapping...' : 
           !poolAddress ? 'No Pool Available' :
           !hasSufficientBalance ? 'Insufficient Balance' :
           needsApproval ? `Approve ${tokenA.symbol} First` :
           !amountIn ? 'Enter Amount' :
           !amountOut ? 'Getting Quote...' :
           'Swap'}
        </button>
      </div>

      {/* Transaction Status */}
      {hash && (
        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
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
          <p className="text-sm text-red-600">
            {error.message.includes('User rejected') ? 
              'Transaction was rejected' : 
              'Transaction failed. Please try again.'}
          </p>
        </div>
      )}
    </div>
  )
}