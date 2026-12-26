import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div className="text-center">
        <p className="num text-5xl font-semibold text-subtle">404</p>
        <h1 className="mt-3 text-lg font-medium text-fg">Esta página no existe o no tienes acceso</h1>
        <p className="mt-1 text-[13px] text-muted">Revisa el enlace o vuelve al resumen.</p>
        <Button variant="secondary" className="mt-5" asChild>
          <Link href="/overview">Ir al resumen</Link>
        </Button>
      </div>
    </div>
  )
}
