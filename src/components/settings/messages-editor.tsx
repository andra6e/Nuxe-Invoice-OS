'use client'

import { RotateCcw } from 'lucide-react'
import * as React from 'react'
import { useRun } from '@/components/forms/use-run'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, fieldAria, FormError, Input, Textarea } from '@/components/ui/field'
import { Segmented } from '@/components/ui/segmented'
import {
  DEFAULT_MESSAGES,
  fillMessage,
  fillSubject,
  MESSAGE_LIMITS,
  sampleVars,
  VARIABLES,
  type InvoiceMessages,
  type MessageField,
  type Variable,
} from '@/lib/invoice-messages'
import { invoiceMessagesSchema } from '@/lib/schemas'
import { saveInvoiceMessages } from '@/server/actions/sharing'

type Channel = 'whatsapp' | 'email'
const FIELDS: Record<Channel, MessageField[]> = { whatsapp: ['whatsapp'], email: ['email_subject', 'email_body'] }

/** Plantillas de un negocio, con la vista previa al lado. */
export function MessagesEditor({
  business,
}: {
  business: { id: string; name: string; invoice_prefix: string; base_currency: string; messages: InvoiceMessages }
}) {
  const saved = { ...DEFAULT_MESSAGES, ...business.messages }
  const [values, setValues] = React.useState(saved)
  const [channel, setChannel] = React.useState<Channel>('whatsapp')
  const { run, pending, error } = useRun()
  // Dónde se inserta una variable: el último campo en el que se escribió.
  const target = React.useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)

  const parsed = invoiceMessagesSchema.safeParse(values)
  const errors = Object.fromEntries(
    parsed.success ? [] : parsed.error.issues.map((i) => [String(i.path[0]), i.message]).reverse(),
  ) as Partial<Record<MessageField, string>>
  const elsewhere = FIELDS[channel === 'whatsapp' ? 'email' : 'whatsapp'].some((f) => errors[f])
  const dirty = (Object.keys(values) as MessageField[]).some((f) => values[f] !== saved[f])
  const original = FIELDS[channel].every((f) => values[f] === DEFAULT_MESSAGES[f])
  const vars = sampleVars(business)

  const set = (field: MessageField, value: string) => setValues((v) => ({ ...v, [field]: value }))

  function insert(variable: Variable) {
    const fields = FIELDS[channel]
    const el = target.current?.isConnected ? target.current : null
    const field = (el?.name as MessageField | undefined) ?? fields.at(-1)!
    const text = values[field]
    const [from, to] = el
      ? [el.selectionStart ?? text.length, el.selectionEnd ?? text.length]
      : [text.length, text.length]
    const token = `{{${variable}}}`
    if (text.length - (to - from) + token.length > MESSAGE_LIMITS[field]) return
    set(field, text.slice(0, from) + token + text.slice(to))
    if (el)
      requestAnimationFrame(() => {
        el.focus()
        el.setSelectionRange(from + token.length, from + token.length)
      })
  }

  const props = (field: MessageField) => ({
    ...fieldAria(`msg-${field}`, errors[field]),
    name: field,
    maxLength: MESSAGE_LIMITS[field],
    value: values[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(field, e.target.value),
  })

  return (
    <form
      className="border-t border-border px-5 py-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (parsed.success) run(() => saveInvoiceMessages(business.id, values))
      }}
    >
      <FormError message={error} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Segmented
          label="Canal"
          value={channel}
          onChange={(c) => {
            target.current = null
            setChannel(c)
          }}
          options={[
            { value: 'whatsapp', label: 'WhatsApp' },
            { value: 'email', label: 'Correo' },
          ]}
        />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={original}
          onClick={() => FIELDS[channel].forEach((f) => set(f, DEFAULT_MESSAGES[f]))}
        >
          <RotateCcw /> Restaurar original
        </Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <div
          className="min-w-0 space-y-3.5"
          onFocus={(e) => {
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
              target.current = e.target
          }}
        >
          {channel === 'email' && (
            <Field label="Asunto" htmlFor="msg-email_subject" error={errors.email_subject}>
              <Input {...props('email_subject')} />
            </Field>
          )}
          {channel === 'whatsapp' ? (
            <Field label="Mensaje" htmlFor="msg-whatsapp" error={errors.whatsapp}>
              <Textarea rows={13} {...props('whatsapp')} />
            </Field>
          ) : (
            <Field label="Mensaje" htmlFor="msg-email_body" error={errors.email_body}>
              <Textarea rows={15} {...props('email_body')} />
            </Field>
          )}
          <div>
            <p id="msg-vars" className="mb-1.5 text-xs font-medium text-muted">
              Insertar dato
            </p>
            <ul aria-labelledby="msg-vars" className="flex flex-wrap gap-1.5">
              {(Object.keys(VARIABLES) as Variable[]).map((v) => (
                <li key={v}>
                  <button
                    type="button"
                    title={`{{${v}}}`}
                    onClick={() => insert(v)}
                    className="h-7 rounded-lg border border-border bg-surface-2/60 px-2.5 text-xs text-muted transition-colors hover:border-accent/40 hover:text-accent"
                  >
                    {VARIABLES[v]}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <section aria-label="Vista previa" className="min-w-0">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <h3 className="text-xs font-medium text-muted">Vista previa</h3>
            <Badge tone="neutral">Datos de ejemplo</Badge>
          </div>
          <div className="rounded-[12px] rounded-tl-[4px] border border-accent/20 bg-accent/[0.07] px-3.5 py-3 text-[13px] leading-5 text-fg">
            {channel === 'email' && (
              <p className="mb-2.5 border-b border-accent/15 pb-2.5 font-medium break-words">
                {fillSubject(values.email_subject, vars).text}
              </p>
            )}
            <p className="break-words whitespace-pre-wrap">
              {fillMessage(channel === 'whatsapp' ? values.whatsapp : values.email_body, vars).text}
            </p>
          </div>
        </section>
      </div>

      <div className="mt-5 flex items-center justify-end gap-3">
        {elsewhere && (
          <p role="alert" className="text-xs text-danger">
            Revisa el mensaje de {channel === 'whatsapp' ? 'correo' : 'WhatsApp'}
          </p>
        )}
        <Button type="submit" variant="primary" loading={pending} disabled={!dirty || !parsed.success}>
          Guardar
        </Button>
      </div>
    </form>
  )
}
