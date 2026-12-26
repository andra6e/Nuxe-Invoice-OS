import { SettingsNav } from '@/components/settings/settings-nav'
import { requireAppContext } from '@/server/session'
import { settingsFor } from '@/server/settings-nav'

/** Marco de Configuración. También lo usan /services y /businesses, que son parte de ella. */
export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const context = await requireAppContext()
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[208px_minmax(0,1fr)] lg:gap-6">
      <SettingsNav allowed={settingsFor(context)} />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
