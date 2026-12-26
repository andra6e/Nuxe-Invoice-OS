'use client'

import { Ban, Mail, PencilLine, Users } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { FormError, NativeSelect } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { useToast } from '@/components/ui/toast'
import { formatRelative } from '@/lib/format'
import { roleLabel } from '@/lib/permissions'
import { cn, initials } from '@/lib/utils'
import { revokeInvitation, updateMemberAccess } from '@/server/actions/members'
import type { Invitation, Member, MembersPayload } from '@/server/types'
import { InviteDialog } from './invite-dialog'

const INVITE_STATUS: Record<Invitation['status'], { label: string; tone: 'accent' | 'success' | 'muted' | 'neutral' }> =
  {
    pending: { label: 'Pendiente', tone: 'accent' },
    accepted: { label: 'Aceptada', tone: 'success' },
    revoked: { label: 'Revocada', tone: 'muted' },
    expired: { label: 'Caducada', tone: 'neutral' },
  }

export function MembersManager({
  orgId,
  timezone,
  data,
  businesses,
}: {
  orgId: string
  timezone: string
  data: MembersPayload
  businesses: { id: string; name: string }[]
}) {
  const [editing, setEditing] = React.useState<Member | null>(null)
  const pendingInvites = data.invitations.filter((i) => i.status === 'pending').length

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          icon={<Users />}
          title="Miembros"
          description={`${data.members.length} ${data.members.length === 1 ? 'persona' : 'personas'}`}
          actions={<InviteDialog orgId={orgId} businesses={businesses} timezone={timezone} />}
        />
        <ul className="divide-y divide-border border-t border-border">
          {data.members.map((m) => (
            <li key={m.user_id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <span
                aria-hidden
                className={cn(
                  'grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold',
                  m.role === 'owner' ? 'bg-accent text-accent-fg' : 'border border-border bg-surface-2 text-muted',
                )}
              >
                {initials(m.full_name || m.email)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-fg">{m.full_name || m.email}</p>
                <p className="truncate text-xs text-muted">
                  {m.full_name ? m.email : ''}
                  {m.role !== 'owner' && (
                    <>
                      {m.full_name ? ' · ' : ''}
                      {m.businesses.length === 0
                        ? 'Sin negocios'
                        : m.businesses.map((b) => `${b.name} (${roleLabel(b.role)})`).join(', ')}
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {m.status === 'suspended' && <Badge tone="danger">Suspendido</Badge>}
                <Badge tone={m.role === 'owner' ? 'accent' : 'neutral'}>{roleLabel(m.role)}</Badge>
                {m.role !== 'owner' && (
                  <Button size="sm" variant="ghost" onClick={() => setEditing(m)}>
                    <PencilLine /> Acceso
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <PanelHeader
          icon={<Mail />}
          title="Invitaciones"
          description={
            pendingInvites > 0 ? `${pendingInvites} pendiente${pendingInvites === 1 ? '' : 's'}` : 'Últimos 90 días'
          }
        />
        {data.invitations.length === 0 ? (
          <EmptyState
            title="Sin invitaciones"
            description="Las invitaciones que crees aparecerán aquí con su estado."
            className="border-t border-border"
          />
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {data.invitations.map((i) => (
              <InvitationRow key={i.id} invitation={i} />
            ))}
          </ul>
        )}
      </Panel>

      {editing && (
        <AccessDialog
          key={editing.user_id}
          orgId={orgId}
          member={editing}
          businesses={businesses}
          grantable={data.grantable_permissions}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function InvitationRow({ invitation: i }: { invitation: Invitation }) {
  const toast = useToast()
  const [pending, start] = React.useTransition()
  const status = INVITE_STATUS[i.status]
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-fg">{i.email}</p>
        <p className="truncate text-xs text-muted">
          {roleLabel(i.role)} · {i.businesses.join(', ')}
          {i.status === 'pending' && ` · caduca ${formatRelative(i.expires_at)}`}
        </p>
      </div>
      <Badge tone={status.tone}>{status.label}</Badge>
      {i.status === 'pending' && (
        <Button
          size="sm"
          variant="ghost"
          loading={pending}
          className="hover:text-danger"
          onClick={() =>
            start(async () => {
              const r = await revokeInvitation(i.id)
              if (r.ok) toast.success(r.message ?? 'Invitación revocada')
              else toast.error(r.error)
            })
          }
        >
          <Ban /> Revocar
        </Button>
      )}
    </li>
  )
}

type AccessRow = { included: boolean; role: 'finance_manager' | 'team_member'; extra: string[] }

function AccessDialog({
  orgId,
  member,
  businesses,
  grantable,
  onClose,
}: {
  orgId: string
  member: Member
  businesses: { id: string; name: string }[]
  grantable: { key: string; description: string }[]
  onClose: () => void
}) {
  const toast = useToast()
  const [pending, start] = React.useTransition()
  const [error, setError] = React.useState<string | null>(null)
  const [suspended, setSuspended] = React.useState(member.status === 'suspended')
  const [rows, setRows] = React.useState<Record<string, AccessRow>>(() =>
    Object.fromEntries(
      businesses.map((b) => {
        const current = member.businesses.find((x) => x.business_id === b.id)
        return [
          b.id,
          { included: !!current, role: current?.role ?? 'team_member', extra: current?.extra_permissions ?? [] },
        ]
      }),
    ),
  )
  const update = (id: string, patch: Partial<AccessRow>) => setRows((r) => ({ ...r, [id]: { ...r[id]!, ...patch } }))

  function save() {
    setError(null)
    start(async () => {
      const result = await updateMemberAccess(orgId, {
        user_id: member.user_id,
        status: suspended ? 'suspended' : 'active',
        businesses: Object.entries(rows)
          .filter(([, r]) => r.included)
          .map(([business_id, r]) => ({ business_id, role: r.role, extra_permissions: r.extra })),
      })
      if (result.ok) {
        toast.success(result.message ?? 'Acceso actualizado')
        onClose()
      } else setError(result.error)
    })
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={`Acceso de ${member.full_name || member.email}`}
        description="Los cambios se aplican en cuanto guardas."
        className="sm:max-w-xl"
      >
        <div className="space-y-4">
          <FormError message={error} />
          {businesses.map((b) => {
            const r = rows[b.id]!
            return (
              <div
                key={b.id}
                className={cn(
                  'rounded-xl border p-3.5 transition-colors',
                  r.included ? 'border-border-strong bg-surface-2/50' : 'border-border',
                )}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex flex-1 cursor-pointer items-center gap-2.5 text-[13px] font-medium text-fg">
                    <input
                      type="checkbox"
                      checked={r.included}
                      onChange={(e) => update(b.id, { included: e.target.checked })}
                      className="size-4 accent-[var(--accent)]"
                    />
                    {b.name}
                  </label>
                  {r.included && (
                    <NativeSelect
                      aria-label={`Rol en ${b.name}`}
                      value={r.role}
                      onChange={(e) => update(b.id, { role: e.target.value as AccessRow['role'] })}
                      className="h-8 w-36"
                    >
                      <option value="finance_manager">Finanzas</option>
                      <option value="team_member">Equipo</option>
                    </NativeSelect>
                  )}
                </div>
                {r.included && grantable.length > 0 && (
                  <fieldset className="mt-3 border-t border-border pt-3">
                    <legend className="sr-only">Permisos extra en {b.name}</legend>
                    <p className="mb-1.5 text-xs text-muted">Permisos extra</p>
                    <div className="grid gap-1 sm:grid-cols-2">
                      {grantable.map((g) => {
                        const on = r.extra.includes(g.key)
                        return (
                          <label key={g.key} className="flex cursor-pointer items-center gap-2 text-xs text-fg">
                            <input
                              type="checkbox"
                              checked={on}
                              onChange={() =>
                                update(b.id, { extra: on ? r.extra.filter((x) => x !== g.key) : [...r.extra, g.key] })
                              }
                              className="size-3.5 accent-[var(--accent)]"
                            />
                            {g.description}
                          </label>
                        )
                      })}
                    </div>
                  </fieldset>
                )}
              </div>
            )
          })}

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-danger/25 px-3.5 py-3 text-[13px]">
            <input
              type="checkbox"
              checked={suspended}
              onChange={(e) => setSuspended(e.target.checked)}
              className="mt-0.5 size-4 accent-[var(--danger)]"
            />
            <span>
              <span className="block font-medium text-fg">Suspender acceso</span>
              <span className="block text-xs text-muted">
                No podrá entrar a ningún negocio. Su historial y auditoría se conservan.
              </span>
            </span>
          </label>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" loading={pending} onClick={save}>
            Guardar acceso
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
