import { Address } from 'viem'

export interface Token {
  address: Address
  symbol: string
  name: string
  decimals: number
  logoUrl?: string
}

// Popular Base network tokens
export const BASE_TOKENS: Token[] = [
  {
    address: '0x4200000000000000000000000000000000000006' as Address,
    symbol: 'WETH',
    name: 'Wrapped Ether',
    decimals: 18,
  },
  {
    address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' as Address,
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
  },
  {
    address: '0x940181a94a35a4569e4529a3cdfb74e38fd98631' as Address,
    symbol: 'AERO',
    name: 'Aerodrome',
    decimals: 18,
  },
  {
    address: '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb' as Address,
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    decimals: 18,
  },
  {
    address: '0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22' as Address,
    symbol: 'cbETH',
    name: 'Coinbase Wrapped Staked ETH',
    decimals: 18,
  },
  {
    address: '0xB6fe221Fe9EeF5aBa221c348bA20A1Bf5e73624c' as Address,
    symbol: 'rETH',
    name: 'Rocket Pool ETH',
    decimals: 18,
  },
  {
    address: '0xc1CBa3fCea344f92D9239c08C0568f6F2F0ee452' as Address,
    symbol: 'wstETH',
    name: 'Wrapped liquid staked Ether 2.0',
    decimals: 18,
  },
  {
    address: '0xfA980cEd6895AC314E7dE34Ef1bFAE90a5AdD21b' as Address,
    symbol: 'PRIME',
    name: 'Echelon Prime',
    decimals: 18,
  },
  {
    address: '0x27D2DECb4bFC9C76F0309b8E88dec3a601Fe25a8' as Address,
    symbol: 'BALD',
    name: 'Bald',
    decimals: 18,
  },
  {
    address: '0x4ed4E862860beD51a9570b96d89aF5E1B0Efefed' as Address,
    symbol: 'DEGEN',
    name: 'Degen',
    decimals: 18,
  },
  {
    address: '0x0578d8A44db98B23BF096A382e016e29a5Ce0ffe' as Address,
    symbol: 'HIGHER',
    name: 'Higher',
    decimals: 18,
  },
  {
    address: '0x532f27101965dd16442E59d40670FaF5eBB142E4' as Address,
    symbol: 'BRETT',
    name: 'Brett',
    decimals: 18,
  }
]

export function findTokenByAddress(address: string): Token | undefined {
  return BASE_TOKENS.find(token => 
    token.address.toLowerCase() === address.toLowerCase()
  )
}

export function findTokenBySymbol(symbol: string): Token | undefined {
  return BASE_TOKENS.find(token => 
    token.symbol.toLowerCase() === symbol.toLowerCase()
  )
}

// Native ETH representation for UI
export const NATIVE_ETH: Token = {
  address: '0x0000000000000000000000000000000000000000' as Address,
  symbol: 'ETH',
  name: 'Ether',
  decimals: 18,
}

export const ALL_TOKENS = [NATIVE_ETH, ...BASE_TOKENS]