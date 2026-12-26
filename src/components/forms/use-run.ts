'use client'

import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useToast } from '@/components/ui/toast'
import type { ActionResult } from '@/lib/action'

/** Ejecuta una acción de servidor con estado de envío, error visible y aviso de éxito. */
export function useRun() {
  const toast = useToast()
  const router = useRouter()
  const [pending, start] = React.useTransition()
  const [error, setError] = React.useState<string | null>(null)

  function run<T>(action: () => Promise<ActionResult<T>>, onDone?: (data: T) => void) {
    setError(null)
    start(async () => {
      const result = await action()
      if (!result) return
      if (!result.ok) return setError(result.error)
      if (result.message) toast.success(result.message)
      router.refresh()
      onDone?.(result.data)
    })
  }

  return { run, pending, error, setError }
}
