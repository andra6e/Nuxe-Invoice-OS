'use client'

import * as React from 'react'
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { useToast } from '@/components/ui/toast'
import type { ActionResult } from '@/lib/action'

/**
 * Conecta un formulario de react-hook-form con una acción de servidor:
 * estado de envío, errores por campo devueltos por el servidor, error general y aviso de éxito.
 */
export function useActionForm<T extends FieldValues, R>(
  form: UseFormReturn<T>,
  action: (values: T) => Promise<ActionResult<R>>,
  opts?: { onSuccess?: (data: R) => void; successToast?: boolean },
) {
  const toast = useToast()
  const [formError, setFormError] = React.useState<string | null>(null)
  const [pending, start] = React.useTransition()

  const onSubmit = form.handleSubmit(
    (values) => {
      setFormError(null)
      start(async () => {
        const result = await action(values)
        if (!result) return
        if (result.ok) {
          if (opts?.successToast !== false && result.message) toast.success(result.message)
          opts?.onSuccess?.(result.data)
          return
        }
        Object.entries(result.fieldErrors ?? {}).forEach(([name, message]) =>
          form.setError(name as Path<T>, { message }),
        )
        // Siempre arriba: un error de un campo que no está en pantalla nunca queda en silencio.
        setFormError(result.fieldErrors ? 'Revisa los campos marcados' : result.error)
      })
    },
    () => setFormError('Revisa los campos marcados'),
  )

  return { onSubmit, pending, formError, setFormError }
}

/** UUID v4 estable por montaje: clave de idempotencia del formulario de alta. */
export function useIdempotencyKey() {
  const [key, setKey] = React.useState(() => crypto.randomUUID())
  return [key, () => setKey(crypto.randomUUID())] as const
}
