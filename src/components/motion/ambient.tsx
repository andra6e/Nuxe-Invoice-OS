import { cn } from '@/lib/utils'

/** x e y en %, tamaño en px, duración y desfase en s, deriva en px. Los ciclos no coinciden entre sí a propósito. */
type Mote = [x: number, y: number, size: number, dur: number, delay: number, dx: number, dy: number, tone?: string]

const SETS = {
  page: [
    [7, 14, 3, 23, 2, 34, -26],
    [38, 5, 2, 29, 9, -22, 18, 'var(--blue)'],
    [61, 9, 3, 26, 15, 28, 22, 'var(--text-subtle)'],
    [93, 40, 2, 31, 6, -30, -34],
  ],
  donut: [
    [13, 24, 3, 19, 4, 16, -20],
    [88, 66, 2, 24, 11, -14, -26, 'var(--blue)'],
    [80, 12, 2, 27, 17, 12, 20, 'var(--text-subtle)'],
  ],
  // Dos por tarjeta, siempre en la esquina del icono, lejos de la cifra.
  kpi0: [
    [72, 14, 2, 21, 3, -14, 16],
    [90, 44, 3, 27, 13, -18, -14, 'var(--text-subtle)'],
  ],
  kpi1: [
    [66, 30, 2, 25, 8, 16, -14, 'var(--blue)'],
    [86, 12, 3, 19, 16, 10, 18],
  ],
  kpi2: [
    [78, 38, 3, 23, 11, -12, -18],
    [60, 10, 2, 28, 1, 20, 12, 'var(--text-subtle)'],
  ],
  kpi3: [
    [70, 20, 2, 20, 14, 18, 16],
    [92, 34, 2, 26, 6, -20, 12, 'var(--blue)'],
  ],
} satisfies Record<string, Mote[]>

/** Partículas: aparecen, se desplazan un poco y se apagan. Solo decoran; no representan ninguna operación. */
export function Motes({ set, className }: { set: keyof typeof SETS; className?: string }) {
  return (
    <span aria-hidden className={cn('motes', className)}>
      {(SETS[set] as Mote[]).map(([x, y, size, dur, delay, dx, dy, tone], i) => (
        <span
          key={i}
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: size,
            height: size,
            color: tone ?? 'var(--accent)',
            animationDuration: `${dur}s`,
            animationDelay: `${delay}s`,
            ['--dx' as string]: `${dx}px`,
            ['--dy' as string]: `${dy}px`,
          }}
        />
      ))}
    </span>
  )
}

/** Luz de fondo del Resumen: tres halos que derivan despacio detrás de los paneles. */
export function AmbientBackdrop() {
  return (
    <div aria-hidden className="ambient">
      <span className="halo halo-a" />
      <span className="halo halo-b" />
      <span className="halo halo-c" />
      <Motes set="page" />
    </div>
  )
}
