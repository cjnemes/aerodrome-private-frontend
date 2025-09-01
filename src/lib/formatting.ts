import { formatUnits } from 'viem'

export function formatTokenBalance(balance: bigint | undefined, decimals: number, maxDecimals = 6): string {
  if (!balance) return '0'
  
  const formatted = formatUnits(balance, decimals)
  const num = parseFloat(formatted)
  
  // For very small numbers, show more precision
  if (num < 0.001 && num > 0) {
    return num.toExponential(2)
  }
  
  // For normal numbers, limit decimal places
  if (num < 1) {
    return num.toFixed(Math.min(6, maxDecimals))
  } else if (num < 1000) {
    return num.toFixed(Math.min(4, maxDecimals))
  } else if (num < 1000000) {
    return num.toFixed(Math.min(2, maxDecimals))
  } else {
    // For large numbers, use K/M notation
    if (num >= 1000000) {
      return (num / 1000000).toFixed(2) + 'M'
    } else if (num >= 1000) {
      return (num / 1000).toFixed(2) + 'K'
    }
  }
  
  return formatted
}

export function formatTokenAmount(amount: string, decimals: number, maxDecimals = 6): string {
  if (!amount || amount === '0' || amount === '0.0') return '0'
  
  const num = parseFloat(amount)
  
  if (num < 0.001 && num > 0) {
    return num.toExponential(2)
  }
  
  if (num < 1) {
    return num.toFixed(Math.min(6, maxDecimals))
  } else if (num < 1000) {
    return num.toFixed(Math.min(4, maxDecimals))
  } else {
    return num.toFixed(Math.min(2, maxDecimals))
  }
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}