import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-12 w-64 rounded-xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Skeleton className="h-[132px] rounded-[16px]" />
        <Skeleton className="h-[132px] rounded-[16px]" />
      </div>
      <Skeleton className="h-[320px] rounded-[16px]" />
    </div>
  )
}
