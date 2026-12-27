import { Skeleton } from '@/components/ui/skeleton'

/** La misma forma que el Resumen: al llegar los datos nada cambia de sitio. */
export default function Loading() {
  return (
    <div className="@container space-y-4" aria-busy="true" aria-label="Cargando">
      <div className="flex h-9 justify-end">
        <Skeleton className="h-9 w-full max-w-[430px] rounded-[10px]" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:gap-4 @4xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Block key={i} className="h-[126px] md:h-[136px]" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 @4xl:grid-cols-[minmax(0,1.86fr)_minmax(0,1fr)]">
        <Block className="h-[390px] @4xl:h-[clamp(330px,43dvh,520px)]" />
        <Block className="h-[390px] @4xl:h-[clamp(330px,43dvh,520px)]" />
      </div>
      <Block className="h-[480px]" />
    </div>
  )
}

const Block = ({ className }: { className: string }) => (
  <div className={`depth overflow-hidden p-5 ${className}`}>
    <Skeleton className="h-4 w-28" />
    <Skeleton className="mt-4 h-7 w-40 max-w-full" />
  </div>
)
