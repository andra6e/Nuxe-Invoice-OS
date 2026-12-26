'use client'

import {
  Check,
  ChevronRight,
  CircleCheck,
  Copy,
  Download,
  FileText,
  Link2,
  Mail,
  MessageCircle,
  Pencil,
  RotateCcw,
  Send,
  Share2,
  TriangleAlert,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { useRun } from '@/components/forms/use-run'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, fieldAria, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { IconBox } from '@/components/ui/panel'
import { Segmented } from '@/components/ui/segmented'
import { useToast } from '@/components/ui/toast'
import { copyText } from '@/lib/clipboard'
import { formatDateTime, formatMoney } from '@/lib/format'
import { canShareFile, fetchInvoiceFile, openShareSheet, saveFile, type InvoiceFile } from '@/lib/invoice-file'
import {
  DEFAULT_MESSAGES,
  fillMessage,
  fillSubject,
  hasVariables,
  mailtoUrl,
  messageVars,
  whatsappNumber,
  whatsappUrl,
  type InvoiceMessages,
} from '@/lib/invoice-messages'
import { emailSchema } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { saveClientContact } from '@/server/actions/clients'
import { createInvoiceLink, issueInvoice, revokeInvoiceLink } from '@/server/actions/invoices'
import { logInvoiceActivity, sendInvoiceEmail } from '@/server/actions/sharing'
import type { ActivityKind, InvoiceActivity, InvoiceDetail, PublicLink } from '@/server/types'

export type ShareContext = {
  business: { name: string; email: string | null; messages: InvoiceMessages }
  client: { email: string | null; phone: string | null; country: string | null; canEdit: boolean }
  fileName: string
  /** Dirección que envía, o null si el envío de correos no está configurado. */
  emailFrom: string | null
  activity: InvoiceActivity[]
  timeZone: string
}

type Step = 'menu' | 'whatsapp' | 'email' | 'copy' | 'link'
type StepProps = { invoice: InvoiceDetail; context: ShareContext; pdf: Pdf; back: () => void; onClose: () => void }

const OPTIONS = [
  { step: 'whatsapp', label: 'WhatsApp', hint: 'Mensaje listo y PDF para adjuntar', icon: MessageCircle },
  { step: 'email', label: 'Correo', hint: 'Con el PDF adjunto', icon: Mail },
  { step: 'copy', label: 'Copiar mensaje', hint: 'Para pegarlo donde quieras', icon: Copy },
  { step: 'link', label: 'Enlace público', hint: 'Ver la factura sin iniciar sesión', icon: Link2 },
] as const

const TITLES: Record<Exclude<Step, 'menu'>, string> = {
  whatsapp: 'Enviar por WhatsApp',
  email: 'Enviar por correo',
  copy: 'Copiar mensaje',
  link: 'Enlace público',
}

/** Compartir una factura (D-093): elegir el canal, revisar y continuar. */
export function InvoiceShare({
  invoice,
  context,
  onClose,
}: {
  invoice: InvoiceDetail
  context: ShareContext
  onClose: () => void
}) {
  const [step, setStep] = React.useState<Step>('menu')
  // Se prepara al abrir: al llegar al canal elegido casi siempre está listo.
  const pdf = useInvoicePdf(invoice)
  const props = { invoice, context, pdf, back: () => setStep('menu'), onClose }
  const needsIssue = invoice.status === 'draft' && step !== 'menu' && step !== 'copy'

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={step === 'menu' ? `Compartir ${invoice.number ?? 'factura'}` : TITLES[step]}
        // Al revisar un envío, el cliente y el total ya están en el resumen.
        description={
          (step === 'whatsapp' || step === 'email') && !needsIssue
            ? undefined
            : `${invoice.document.client.name} · ${formatMoney(invoice.total, invoice.currency)}`
        }
        className="sm:max-w-md"
      >
        <div key={needsIssue ? 'issue' : step} className="rise">
          {step === 'menu' ? (
            <ul className="-mx-2 -my-1 space-y-0.5">
              {OPTIONS.map((o) => (
                <li key={o.step}>
                  <button
                    type="button"
                    onClick={() => setStep(o.step)}
                    className="group flex w-full items-center gap-3 rounded-[12px] px-2 py-2 text-left transition-colors hover:bg-surface-2"
                  >
                    <IconBox className="transition-colors group-hover:border-accent/40 group-hover:text-accent">
                      <o.icon />
                    </IconBox>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium text-fg">{o.label}</span>
                      <span className="block truncate text-xs text-muted">{o.hint}</span>
                    </span>
                    <ChevronRight
                      aria-hidden
                      className="size-4 text-subtle transition-transform group-hover:translate-x-0.5"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : needsIssue ? (
            <IssueFirst {...props} />
          ) : step === 'whatsapp' ? (
            <WhatsAppStep {...props} />
          ) : step === 'email' ? (
            <EmailStep {...props} />
          ) : step === 'copy' ? (
            <CopyStep {...props} />
          ) : (
            <LinkStep {...props} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Siempre a la vista, aunque el mensaje sea largo. */
const STICKY = 'sticky -bottom-4 -mx-5 -mb-4 mt-4 border-t border-border bg-surface px-5 py-3'

// ───────────────────────── documento

type Pdf = { file?: InvoiceFile; loading: boolean; failed: boolean; retry: () => void }

function useInvoicePdf({ id, status, snapshot_id, paid }: InvoiceDetail): Pdf {
  const [attempt, setAttempt] = React.useState(0)
  // El PDF imprime lo cobrado: si cambia, es otro documento.
  const key = status === 'issued' ? `${snapshot_id}:${paid}:${attempt}` : null
  const [result, setResult] = React.useState<{ key: string; file?: InvoiceFile } | null>(null)
  React.useEffect(() => {
    if (!key) return
    const request = new AbortController()
    fetchInvoiceFile(id, 'pdf', { sharing: true, signal: request.signal }).then(
      (file) => setResult({ key, file }),
      () => !request.signal.aborted && setResult({ key }),
    )
    return () => request.abort()
  }, [id, key])
  const current = result?.key === key ? result : null
  return {
    file: current?.file,
    loading: !!key && !current,
    failed: !!current && !current.file,
    retry: () => setAttempt((n) => n + 1),
  }
}

/** Lo que se va a compartir: a quién, cuánto y qué archivo. */
function Summary({ invoice, context, pdf }: Pick<StepProps, 'invoice' | 'context' | 'pdf'>) {
  const partial = Number(invoice.paid) > 0
  return (
    <dl className="space-y-1.5 rounded-[12px] border border-border bg-surface-2/40 px-3.5 py-3 text-[13px]">
      <Row label="Cliente">{invoice.document.client.name}</Row>
      <Row label="Total">
        <span className="num">{formatMoney(invoice.total, invoice.currency)}</span>
        {partial && (
          <span className="num text-xs text-muted"> · quedan {formatMoney(invoice.balance, invoice.currency)}</span>
        )}
      </Row>
      <Row label="Adjunto">
        <span className="inline-flex max-w-full items-center gap-1.5">
          <FileText aria-hidden className="size-3.5 shrink-0 text-muted" />
          <span className="truncate" title={context.fileName}>
            {context.fileName}
          </span>
        </span>
        <span aria-live="polite" className="num block text-xs text-muted">
          {pdf.loading ? (
            'Preparando…'
          ) : pdf.file ? (
            `PDF · ${Math.max(1, Math.round(pdf.file.blob.size / 1024))} KB`
          ) : (
            <span className="text-danger">
              No se pudo preparar.{' '}
              <button type="button" onClick={pdf.retry} className="underline underline-offset-2">
                Reintentar
              </button>
            </span>
          )}
        </span>
      </Row>
    </dl>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-fg">{children}</dd>
    </div>
  )
}

// ───────────────────────── mensaje

function useMessage(original: string) {
  const [edited, setEdited] = React.useState<string | null>(null)
  return { value: edited ?? original, changed: edited !== null, set: setEdited, reset: () => setEdited(null) }
}
type Message = ReturnType<typeof useMessage>

const messageError = (text: string) =>
  !text.trim() ? 'Escribe el mensaje' : hasVariables(text) ? 'Queda una variable {{…}} sin rellenar' : undefined

/** El mensaje tal como llega. «Editar» lo cambia solo esta vez; la plantilla vive en Configuración. */
function MessageBox({ id, message, max, error }: { id: string; message: Message; max: number; error?: string }) {
  const [editing, setEditing] = React.useState(false)
  const open = editing || !!error
  return (
    <div className="space-y-1.5">
      <div className="flex min-h-7 items-center gap-1">
        <label htmlFor={open ? id : undefined} className="flex-1 text-xs font-medium text-muted">
          Mensaje
        </label>
        {message.changed && (
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={message.reset}>
            <RotateCcw /> Deshacer
          </Button>
        )}
        <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditing(!open)}>
          {open ? <Check /> : <Pencil />} {open ? 'Ver' : 'Editar'}
        </Button>
      </div>
      {open ? (
        <Textarea
          {...fieldAria(id, error)}
          autoFocus
          rows={9}
          maxLength={max}
          value={message.value}
          onChange={(e) => message.set(e.target.value)}
        />
      ) : (
        <p
          tabIndex={0}
          aria-label="Vista previa del mensaje"
          className="max-h-48 overflow-y-auto rounded-[12px] rounded-tl-[4px] border border-accent/20 bg-accent/[0.07] px-3.5 py-3 text-[13px] leading-5 break-words whitespace-pre-wrap text-fg"
        >
          {message.value}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

function Missing({ fields }: { fields: string[] }) {
  if (fields.length === 0) return null
  return (
    <Notice>
      La factura no tiene {fields.map((f) => f.toLowerCase()).join(', ')}: ese renglón no sale. Puedes completarlo con
      «Editar».
    </Notice>
  )
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-[10px] border border-expense/30 bg-expense-soft px-3 py-2 text-xs text-expense">
      <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

/** Guardar el contacto recién escrito evita volver a pedirlo la próxima vez. */
function SaveContact({
  show,
  name,
  checked,
  onChange,
}: {
  show: boolean
  name: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  if (!show) return null
  return (
    <label className="flex items-center gap-2 text-xs text-muted">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-[var(--accent)]"
      />
      Guardar en la ficha de {name}
    </label>
  )
}

/** Anota lo hecho y refresca el historial. Si falla, se dice: lo compartido sigue hecho. */
function useActivityLog(invoiceId: string) {
  const router = useRouter()
  const toast = useToast()
  return async (
    ...events: { kind: Exclude<ActivityKind, 'email'>; channel?: 'whatsapp' | 'email'; recipient?: string }[]
  ) => {
    try {
      for (const event of events) {
        const result = await logInvoiceActivity(invoiceId, event)
        if (!result.ok) throw new Error(result.error)
      }
      router.refresh()
    } catch {
      toast.error('No se pudo anotar en el historial')
    }
  }
}

function Done({
  title,
  success,
  children,
  actions,
  onClose,
}: {
  title: string
  success?: boolean
  children: React.ReactNode
  actions?: React.ReactNode
  onClose: () => void
}) {
  return (
    <div className="rise" role="status">
      <div className="flex items-start gap-3">
        <IconBox className={success ? 'border-success/30 text-success' : 'border-accent/30 text-accent'}>
          {success ? <CircleCheck className="animate-[check-pop_320ms_var(--ease-out)]" /> : <Send />}
        </IconBox>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-fg">{title}</p>
          <div className="mt-0.5 text-[13px] text-muted">{children}</div>
        </div>
      </div>
      <DialogFooter>
        {actions}
        <Button variant="primary" onClick={onClose}>
          Listo
        </Button>
      </DialogFooter>
    </div>
  )
}

// ───────────────────────── emitir antes

function IssueFirst({ invoice, back }: StepProps) {
  const [key] = useIdempotencyKey()
  const { run, pending, error } = useRun()
  // Emitida, espera a que llegue la factura con su número para seguir con ella.
  const [issued, setIssued] = React.useState(false)
  return (
    <div className="space-y-3">
      <FormError message={error} />
      <p className="text-[13px] text-muted">
        {invoice.can.issue
          ? invoice.number
            ? `Para enviarla, primero se emite como ${invoice.number}.`
            : 'Para enviarla, primero se emite y toma su número.'
          : 'Esta factura todavía no se ha emitido, y no tienes permiso para emitirla.'}
      </p>
      {invoice.can.issue && !invoice.service_period_start && (
        <Notice>No tiene período de servicio: contará en el mes de su emisión.</Notice>
      )}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={back}>
          Atrás
        </Button>
        {invoice.can.issue && (
          <Button
            variant="primary"
            loading={pending || issued}
            onClick={() =>
              run(
                () => issueInvoice(invoice.id, invoice.version, key),
                () => setIssued(true),
              )
            }
          >
            Emitir y continuar
          </Button>
        )}
      </DialogFooter>
    </div>
  )
}

// ───────────────────────── WhatsApp

function WhatsAppStep({ invoice, context, pdf, back, onClose }: StepProps) {
  const { client, business } = context
  const name = invoice.document.client.name
  const filled = fillMessage(
    business.messages.whatsapp ?? DEFAULT_MESSAGES.whatsapp,
    messageVars(invoice, business.name),
  )
  const message = useMessage(filled.text)
  const [phone, setPhone] = React.useState(client.phone ?? '')
  const [checked, setChecked] = React.useState(false)
  const [save, setSave] = React.useState(!client.phone)
  const [opened, setOpened] = React.useState<'chat' | 'sheet' | null>(null)
  const [touch] = React.useState(() => matchMedia('(pointer: coarse)').matches)
  const toast = useToast()
  const log = useActivityLog(invoice.id)
  const { run } = useRun()

  const { number, error: phoneError } = whatsappNumber(phone, client.country)
  // El guardado en la ficha se avisa enseguida; el que se está escribiendo, al continuar.
  const shownError = phoneError && (checked || phone === client.phone) ? phoneError : undefined
  const textError = messageError(message.value)
  const known = client.phone ? whatsappNumber(client.phone, client.country).number : undefined
  const canSave = client.canEdit && !!number && number !== known
  const sheet = !!pdf.file && canShareFile(pdf.file)
  const url = number ? whatsappUrl(number, message.value) : undefined

  function remember() {
    if (canSave && save) run(() => saveClientContact(invoice.client_id, { phone: `+${number}` }))
  }

  /** Va en un enlace de verdad: el navegador no lo bloquea como ventana emergente. */
  function openChat(e: React.MouseEvent, withFile: boolean) {
    setChecked(true)
    if (!number || textError || (withFile && pdf.loading)) return e.preventDefault()
    const file = withFile ? pdf.file : undefined
    if (file) void saveFile(file)
    remember()
    void log(...(file ? [{ kind: 'pdf_downloaded' as const }] : []), {
      kind: 'whatsapp_opened',
      channel: 'whatsapp',
      recipient: `+${number}`,
    })
    setOpened((o) => o ?? 'chat')
  }

  async function sharePdf() {
    setChecked(true)
    if (!pdf.file || textError) return
    // Algunas versiones de WhatsApp descartan el texto que acompaña a un archivo: también queda copiado.
    const copied = copyText(message.value)
    try {
      if (!(await openShareSheet(pdf.file, message.value))) return
      await copied
      remember()
      void log({ kind: 'file_shared' })
      setOpened('sheet')
    } catch {
      toast.error('Este dispositivo no pudo compartir el PDF. Descárgalo y adjúntalo en el chat')
    }
  }

  if (opened)
    return (
      <Done
        title={opened === 'sheet' ? 'PDF compartido' : 'WhatsApp abierto'}
        onClose={onClose}
        actions={
          <>
            {pdf.file && (
              <Button
                variant="ghost"
                onClick={async () => {
                  if (await saveFile(pdf.file!)) void log({ kind: 'pdf_downloaded' })
                }}
              >
                <Download /> PDF
              </Button>
            )}
            {url && (
              <Button asChild>
                <a href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => openChat(e, false)}>
                  <MessageCircle /> Abrir chat
                </a>
              </Button>
            )}
          </>
        }
      >
        {opened === 'sheet'
          ? 'Si el mensaje no apareció junto al PDF, pégalo: ya está copiado.'
          : pdf.file && !touch
            ? 'El PDF está en tus descargas: arrástralo al chat y pulsa enviar. WhatsApp no permite adjuntarlo desde aquí.'
            : 'Adjunta el PDF en el chat antes de enviar. WhatsApp no permite hacerlo desde aquí.'}
      </Done>
    )

  return (
    <div className="space-y-3.5">
      <Summary invoice={invoice} context={context} pdf={pdf} />
      <Field
        label={`WhatsApp de ${name}`}
        htmlFor="share-phone"
        error={shownError}
        hint={client.country ? undefined : 'Con código de país'}
      >
        <Input
          {...fieldAria('share-phone', shownError, !client.country)}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          maxLength={40}
          autoFocus={!client.phone}
          placeholder="+504 9999 9999"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="num"
        />
      </Field>
      <SaveContact show={canSave} name={name} checked={save} onChange={setSave} />
      <MessageBox id="share-wa" message={message} max={1500} error={checked ? textError : undefined} />
      {!message.changed && <Missing fields={filled.missing} />}
      <p className="text-xs text-subtle">
        {sheet
          ? 'Elige WhatsApp y el chat; el mensaje va incluido y queda copiado.'
          : 'Se abre el chat con el mensaje y se descarga el PDF para que lo adjuntes.'}
      </p>
      <DialogFooter className={STICKY}>
        <Button type="button" variant="ghost" onClick={back}>
          Atrás
        </Button>
        {sheet && (
          <Button asChild>
            <a
              href={url ?? '#'}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => openChat(e, false)}
              className={cn(!number && 'opacity-60')}
            >
              <MessageCircle /> Abrir chat
            </a>
          </Button>
        )}
        {sheet ? (
          <Button variant="primary" onClick={sharePdf}>
            <Share2 /> Compartir PDF
          </Button>
        ) : pdf.loading ? (
          <Button type="button" variant="primary" loading>
            <MessageCircle /> Abrir WhatsApp
          </Button>
        ) : (
          <Button asChild variant="primary">
            <a href={url ?? '#'} target="_blank" rel="noopener noreferrer" onClick={(e) => openChat(e, true)}>
              <MessageCircle /> Abrir WhatsApp
            </a>
          </Button>
        )}
      </DialogFooter>
    </div>
  )
}

// ───────────────────────── correo

function EmailStep({ invoice, context, pdf, back, onClose }: StepProps) {
  const { client, business, emailFrom, activity, timeZone } = context
  const name = invoice.document.client.name
  const vars = messageVars(invoice, business.name)
  const body = fillMessage(business.messages.email_body ?? DEFAULT_MESSAGES.email_body, vars)
  const heading = fillSubject(business.messages.email_subject ?? DEFAULT_MESSAGES.email_subject, vars)
  const message = useMessage(body.text)
  const subject = useMessage(heading.text)
  const [to, setTo] = React.useState(client.email ?? '')
  const [checked, setChecked] = React.useState(false)
  const [save, setSave] = React.useState(!client.email)
  const [state, setState] = React.useState<'ready' | 'sending' | 'sent' | 'opened' | 'failed'>('ready')
  const [error, setError] = React.useState<string | null>(null)
  const [key, renewKey] = useIdempotencyKey()
  const router = useRouter()
  const log = useActivityLog(invoice.id)
  const { run } = useRun()

  const parsed = emailSchema.safeParse(to)
  const address = parsed.success ? parsed.data : null
  const toError = !checked || address ? undefined : to.trim() ? 'Escribe un correo válido' : 'Escribe el correo'
  const subjectError = !subject.value.trim()
    ? 'Escribe el asunto'
    : hasVariables(subject.value)
      ? 'Queda una variable {{…}} sin rellenar'
      : undefined
  const textError = messageError(message.value)
  const valid = !!address && !subjectError && !textError
  const canSave = client.canEdit && !!address && address !== client.email?.toLowerCase()
  const before = activity.find(
    (a) => a.kind === 'email' && a.recipient === address && (a.status === 'sent' || a.status === 'unknown'),
  )

  function remember() {
    if (canSave && save) run(() => saveClientContact(invoice.client_id, { email: address }))
  }

  async function send() {
    setChecked(true)
    if (!valid || state === 'sending') return
    setState('sending')
    setError(null)
    try {
      const result = await sendInvoiceEmail(
        invoice.id,
        { to: address, subject: subject.value, message: message.value, again: before?.status === 'sent' },
        key,
      )
      // Con respuesta, el siguiente intento es otro envío; sin ella, repetir la clave evita mandarlo dos veces.
      renewKey()
      if (result.ok) {
        remember()
        setState('sent')
      } else {
        setError(result.error)
        setState('failed')
      }
      router.refresh()
    } catch {
      setError('Se perdió la conexión. Vuelve a pulsar «Enviar»: si ya salió, no se repite')
      setState('failed')
    }
  }

  function openMail(e: React.MouseEvent) {
    setChecked(true)
    if (!valid || pdf.loading) return e.preventDefault()
    if (pdf.file) void saveFile(pdf.file)
    remember()
    void log(...(pdf.file ? [{ kind: 'pdf_downloaded' as const }] : []), {
      kind: 'mail_opened',
      channel: 'email',
      recipient: address!,
    })
    setState('opened')
  }

  if (state === 'sent')
    return (
      <Done title="Correo enviado correctamente" success onClose={onClose}>
        A {address}, con {context.fileName}.
      </Done>
    )
  if (state === 'opened')
    return (
      <Done title="Correo abierto en tu programa" onClose={onClose}>
        El PDF está en tus descargas: adjúntalo y envía el correo desde ahí.
      </Done>
    )

  const busy = state === 'sending'
  return (
    <form
      className="space-y-3.5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (emailFrom) void send()
      }}
    >
      {error && <FormError message={error} />}
      <Summary invoice={invoice} context={context} pdf={pdf} />
      <fieldset disabled={busy} className="space-y-3.5">
        <Field label="Para" htmlFor="share-to" error={toError}>
          <Input
            {...fieldAria('share-to', toError)}
            type="email"
            autoComplete="off"
            maxLength={254}
            autoFocus={!client.email}
            placeholder="cliente@correo.com"
            value={to}
            onChange={(e) => {
              setTo(e.target.value)
              renewKey()
            }}
          />
        </Field>
        <SaveContact show={canSave} name={name} checked={save} onChange={setSave} />
        <Field label="Asunto" htmlFor="share-subject" error={checked ? subjectError : undefined}>
          <Input
            {...fieldAria('share-subject', checked ? subjectError : undefined)}
            maxLength={200}
            value={subject.value}
            onChange={(e) => subject.set(e.target.value)}
          />
        </Field>
        <MessageBox id="share-mail" message={message} max={5000} error={checked ? textError : undefined} />
      </fieldset>
      {!message.changed && <Missing fields={[...new Set([...body.missing, ...heading.missing])]} />}
      {before && (
        <Notice>
          {before.status === 'sent' ? 'Ya se envió a esta dirección' : 'Un envío a esta dirección quedó sin confirmar'}:{' '}
          {formatDateTime(before.at, timeZone)}
        </Notice>
      )}
      <div className="flex items-start justify-between gap-3 text-xs text-subtle">
        <p className="min-w-0 break-words">
          {emailFrom
            ? `Sale de ${emailFrom}. Responden a ${business.email ?? emailFrom}.`
            : 'El envío directo no está conectado. Se abre tu programa de correo y se descarga el PDF para que lo adjuntes.'}
        </p>
        {emailFrom && (
          <span aria-live="polite" className="shrink-0">
            <Badge tone={state === 'failed' ? 'danger' : 'neutral'}>
              {busy ? 'Envío en proceso' : state === 'failed' ? 'Error de envío' : 'Sin enviar'}
            </Badge>
          </span>
        )}
      </div>
      <DialogFooter className={STICKY}>
        <Button type="button" variant="ghost" onClick={back} disabled={busy}>
          Atrás
        </Button>
        {emailFrom ? (
          <Button type="submit" variant="primary" loading={busy}>
            <Send /> {before?.status === 'sent' ? 'Enviar de nuevo' : 'Enviar'}
          </Button>
        ) : pdf.loading ? (
          <Button type="button" variant="primary" loading>
            <Mail /> Abrir en mi correo
          </Button>
        ) : (
          <Button asChild variant="primary">
            <a href={valid ? mailtoUrl(address, subject.value, message.value) : '#'} onClick={openMail}>
              <Mail /> Abrir en mi correo
            </a>
          </Button>
        )}
      </DialogFooter>
    </form>
  )
}

// ───────────────────────── copiar

function CopyStep({ invoice, context, back }: StepProps) {
  const { business } = context
  const vars = messageVars(invoice, business.name)
  const whatsapp = fillMessage(business.messages.whatsapp ?? DEFAULT_MESSAGES.whatsapp, vars)
  const body = fillMessage(business.messages.email_body ?? DEFAULT_MESSAGES.email_body, vars)
  const heading = fillSubject(business.messages.email_subject ?? DEFAULT_MESSAGES.email_subject, vars)
  const messages = { whatsapp: useMessage(whatsapp.text), email: useMessage(body.text) }
  const [channel, setChannel] = React.useState<'whatsapp' | 'email'>('whatsapp')
  const [copied, setCopied] = React.useState<string | null>(null)
  const toast = useToast()
  const log = useActivityLog(invoice.id)
  const message = messages[channel]
  const error = messageError(message.value)

  async function copy(what: 'message' | 'subject') {
    if (!(await copyText(what === 'subject' ? heading.text : message.value))) {
      toast.error('No se pudo copiar. Selecciona el texto y cópialo a mano')
      return
    }
    setCopied(`${channel}-${what}`)
    window.setTimeout(() => setCopied(null), 2000)
    if (what === 'message') void log({ kind: 'message_copied', channel })
  }

  return (
    <div className="space-y-3.5">
      <Segmented
        label="Mensaje"
        value={channel}
        onChange={setChannel}
        options={[
          { value: 'whatsapp', label: 'WhatsApp' },
          { value: 'email', label: 'Correo' },
        ]}
      />
      {channel === 'email' && (
        <div className="flex items-center gap-2 rounded-[10px] border border-border px-3 py-1.5 text-[13px]">
          <span className="shrink-0 text-xs text-muted">Asunto</span>
          <span className="min-w-0 flex-1 truncate text-fg">{heading.text}</span>
          <Button size="icon-sm" variant="ghost" aria-label="Copiar asunto" onClick={() => copy('subject')}>
            {copied === 'email-subject' ? <Check className="text-success" /> : <Copy />}
          </Button>
        </div>
      )}
      <MessageBox key={channel} id={`copy-${channel}`} message={message} max={5000} error={error} />
      {!message.changed && <Missing fields={channel === 'email' ? body.missing : whatsapp.missing} />}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={back}>
          Atrás
        </Button>
        <Button variant="primary" disabled={!!error} onClick={() => copy('message')}>
          {copied === `${channel}-message` ? <Check /> : <Copy />}
          <span aria-live="polite">{copied === `${channel}-message` ? 'Copiado' : 'Copiar mensaje'}</span>
        </Button>
      </DialogFooter>
    </div>
  )
}

// ───────────────────────── enlace público

function LinkStep({ invoice, context, back }: StepProps) {
  const [days, setDays] = React.useState(30)
  const [url, setUrl] = React.useState<string | null>(null)
  const [copied, setCopied] = React.useState(false)
  const toast = useToast()
  const { run, pending, error } = useRun()

  async function copy() {
    if (await copyText(url!)) setCopied(true)
    else toast.error('No se pudo copiar. Selecciona el enlace y cópialo a mano')
  }

  return (
    <div className="space-y-3">
      <FormError message={error} />
      <p className="text-[13px] text-muted">
        Quien tenga el enlace ve esta factura sin iniciar sesión, hasta que caduque o lo revoques.
      </p>
      {url ? (
        <Field label="Enlace" htmlFor="share-url" hint="Cópialo ahora: por seguridad no se vuelve a mostrar">
          <div className="flex gap-2">
            <Input id="share-url" readOnly value={url} onFocus={(e) => e.target.select()} />
            <Button variant="primary" onClick={copy}>
              {copied ? <Check /> : <Copy />} {copied ? 'Copiado' : 'Copiar'}
            </Button>
          </div>
        </Field>
      ) : (
        <div className="flex items-end gap-2">
          <Field label="Caduca en" htmlFor="share-days" className="flex-1">
            <NativeSelect id="share-days" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>7 días</option>
              <option value={30}>30 días</option>
              <option value={90}>90 días</option>
              <option value={365}>1 año</option>
            </NativeSelect>
          </Field>
          <Button
            variant="primary"
            loading={pending}
            onClick={() =>
              run(
                () => createInvoiceLink(invoice.id, days),
                (data) => setUrl(data.url),
              )
            }
          >
            Crear enlace
          </Button>
        </div>
      )}
      {invoice.links.length > 0 && (
        <ul className="divide-y divide-border rounded-[12px] border border-border">
          {invoice.links.map((link) => (
            <LinkRow key={link.id} link={link} timeZone={context.timeZone} />
          ))}
        </ul>
      )}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={back}>
          Atrás
        </Button>
      </DialogFooter>
    </div>
  )
}

function LinkRow({ link, timeZone }: { link: PublicLink; timeZone: string }) {
  const { run, pending, error } = useRun()
  return (
    <li className="flex flex-wrap items-center gap-2 px-3 py-2.5 text-xs">
      <Badge tone={link.active ? 'success' : 'neutral'}>
        {link.active ? 'Activo' : link.revoked_at ? 'Revocado' : 'Caducado'}
      </Badge>
      <span className="min-w-0 flex-1 text-muted">
        Caduca {formatDateTime(link.expires_at, timeZone)} ·{' '}
        {link.access_count === 0
          ? 'sin visitas'
          : `${link.access_count} ${link.access_count === 1 ? 'visita' : 'visitas'}`}
      </span>
      {link.active && (
        <Button size="sm" variant="ghost" loading={pending} onClick={() => run(() => revokeInvoiceLink(link.id))}>
          Revocar
        </Button>
      )}
      {error && <span className="w-full text-danger">{error}</span>}
    </li>
  )
}
