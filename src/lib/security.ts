import { Address, isAddress } from 'viem'

export class SecurityUtils {
  static validateAddress(address: string): boolean {
    return isAddress(address)
  }

  static sanitizeTokenAmount(amount: string): string {
    const sanitized = amount.replace(/[^0-9.]/g, '')
    const parts = sanitized.split('.')
    if (parts.length > 2) {
      return parts[0] + '.' + parts.slice(1).join('')
    }
    return sanitized
  }

  static validateSlippage(slippage: string): boolean {
    const num = parseFloat(slippage)
    return !isNaN(num) && num >= 0.1 && num <= 50
  }

  static formatAddressForDisplay(address: string): string {
    if (!this.validateAddress(address)) return 'Invalid Address'
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  static isValidTokenAmount(amount: string): boolean {
    if (!amount || amount === '0' || amount === '0.0') return false
    const num = parseFloat(amount)
    return !isNaN(num) && num > 0 && isFinite(num)
  }

  static calculateMinimumReceived(
    amount: string, 
    slippage: string
  ): string {
    const amountNum = parseFloat(amount)
    const slippageNum = parseFloat(slippage)
    
    if (isNaN(amountNum) || isNaN(slippageNum)) return '0'
    
    const minReceived = amountNum * (1 - slippageNum / 100)
    return minReceived.toFixed(6)
  }

  static generateSecureDeadline(): number {
    return Math.floor(Date.now() / 1000) + 1200 // 20 minutes from now
  }

  static validateDeadline(deadline: number): boolean {
    const now = Math.floor(Date.now() / 1000)
    return deadline > now && deadline < now + 3600 // Within 1 hour
  }
}

export interface TransactionConfig {
  gasLimit?: bigint
  maxFeePerGas?: bigint
  maxPriorityFeePerGas?: bigint
}

export class TransactionSecurity {
  static DEFAULT_GAS_LIMIT = 300000n

  static createSecureTransactionConfig(): TransactionConfig {
    return {
      gasLimit: this.DEFAULT_GAS_LIMIT,
    }
  }

  static validateTransactionInputs(params: {
    tokenA: Address
    tokenB: Address
    amountIn: string
    amountOutMin: string
    deadline: number
  }): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!SecurityUtils.validateAddress(params.tokenA)) {
      errors.push('Invalid token A address')
    }

    if (!SecurityUtils.validateAddress(params.tokenB)) {
      errors.push('Invalid token B address')
    }

    if (params.tokenA === params.tokenB) {
      errors.push('Cannot swap the same token')
    }

    if (!SecurityUtils.isValidTokenAmount(params.amountIn)) {
      errors.push('Invalid input amount')
    }

    if (!SecurityUtils.isValidTokenAmount(params.amountOutMin)) {
      errors.push('Invalid minimum output amount')
    }

    if (!SecurityUtils.validateDeadline(params.deadline)) {
      errors.push('Invalid transaction deadline')
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }
}

export const SECURITY_WARNINGS = {
  HIGH_SLIPPAGE: 'High slippage tolerance (>5%) may result in significant price impact.',
  LONG_DEADLINE: 'Transaction deadline is more than 30 minutes away.',
  LARGE_AMOUNT: 'This is a large transaction. Please double-check all details.',
  UNTRUSTED_TOKEN: 'This token is not in our verified list. Please verify the contract address.',
} as const

export class SecurityChecker {
  static checkSlippageWarning(slippage: string): string | null {
    const slippageNum = parseFloat(slippage)
    if (slippageNum > 5) {
      return SECURITY_WARNINGS.HIGH_SLIPPAGE
    }
    return null
  }

  static checkDeadlineWarning(deadline: number): string | null {
    const now = Math.floor(Date.now() / 1000)
    if (deadline - now > 1800) { // 30 minutes
      return SECURITY_WARNINGS.LONG_DEADLINE
    }
    return null
  }

  static checkTransactionSize(amount: string, tokenSymbol: string): string | null {
    const amountNum = parseFloat(amount)
    
    // Define large transaction thresholds
    const thresholds: Record<string, number> = {
      'USDC': 10000,
      'WETH': 5,
      'AERO': 50000,
    }

    const threshold = thresholds[tokenSymbol] || 1000
    
    if (amountNum > threshold) {
      return SECURITY_WARNINGS.LARGE_AMOUNT
    }
    
    return null
  }
}