'use client'

import { useState } from 'react'

interface SecurityAlertProps {
  type: 'warning' | 'error' | 'info'
  title: string
  message: string
  onDismiss?: () => void
  showDismiss?: boolean
}

export function SecurityAlert({ 
  type, 
  title, 
  message, 
  onDismiss, 
  showDismiss = true 
}: SecurityAlertProps) {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) return null

  const handleDismiss = () => {
    setDismissed(true)
    onDismiss?.()
  }

  const getAlertStyles = () => {
    switch (type) {
      case 'error':
        return {
          container: 'bg-red-50 border-red-200',
          icon: '🚨',
          title: 'text-red-800',
          message: 'text-red-700'
        }
      case 'warning':
        return {
          container: 'bg-yellow-50 border-yellow-200',
          icon: '⚠️',
          title: 'text-yellow-800',
          message: 'text-yellow-700'
        }
      case 'info':
        return {
          container: 'bg-blue-50 border-blue-200',
          icon: 'ℹ️',
          title: 'text-blue-800',
          message: 'text-blue-700'
        }
    }
  }

  const styles = getAlertStyles()

  return (
    <div className={`border rounded-lg p-4 ${styles.container}`}>
      <div className="flex items-start">
        <div className="mr-3 mt-0.5 text-lg">
          {styles.icon}
        </div>
        <div className="flex-1">
          <h4 className={`font-medium text-sm ${styles.title}`}>
            {title}
          </h4>
          <p className={`text-sm mt-1 ${styles.message}`}>
            {message}
          </p>
        </div>
        {showDismiss && (
          <button
            onClick={handleDismiss}
            className={`ml-2 text-lg hover:opacity-70 ${styles.title}`}
          >
            ×
          </button>
        )}
      </div>
    </div>
  )
}

interface SecurityWarningsProps {
  warnings: Array<{
    type: 'warning' | 'error' | 'info'
    title: string
    message: string
  }>
}

export function SecurityWarnings({ warnings }: SecurityWarningsProps) {
  if (warnings.length === 0) return null

  return (
    <div className="space-y-3">
      {warnings.map((warning, index) => (
        <SecurityAlert
          key={index}
          type={warning.type}
          title={warning.title}
          message={warning.message}
        />
      ))}
    </div>
  )
}