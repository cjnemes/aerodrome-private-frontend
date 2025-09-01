'use client'

import { useConnect, useAccount, useDisconnect } from 'wagmi'
import { useState } from 'react'

export function WalletConnect() {
  const { connectors, connect, status, error } = useConnect()
  const { address, isConnected } = useAccount()
  const { disconnect } = useDisconnect()
  const [showConnectors, setShowConnectors] = useState(false)

  if (isConnected) {
    return (
      <div className="flex items-center gap-4 p-4 bg-gray-100 rounded-lg">
        <div className="text-sm">
          <div className="font-semibold">Connected</div>
          <div className="text-gray-600">
            {address?.slice(0, 6)}...{address?.slice(-4)}
          </div>
        </div>
        <button
          onClick={() => disconnect()}
          className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors"
        >
          Disconnect
        </button>
      </div>
    )
  }

  return (
    <div className="p-4 bg-gray-100 rounded-lg">
      <button
        onClick={() => setShowConnectors(!showConnectors)}
        className="w-full px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
      >
        Connect Wallet
      </button>
      
      {showConnectors && (
        <div className="mt-4 space-y-2">
          {connectors.map((connector) => (
            <button
              key={connector.uid}
              onClick={() => {
                connect({ connector })
                setShowConnectors(false)
              }}
              disabled={status === 'pending'}
              className="w-full p-2 text-left bg-white border rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              {connector.name}
              {status === 'pending' && connector.name && ' (connecting...)'}
            </button>
          ))}
        </div>
      )}
      
      {error && (
        <div className="mt-2 p-2 text-sm text-red-600 bg-red-50 rounded-md">
          {error.message}
        </div>
      )}
    </div>
  )
}