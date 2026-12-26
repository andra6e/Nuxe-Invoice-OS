import { Logo } from '@/components/shell/sidebar'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <div
        aria-hidden
        className="dot-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(60%_50%_at_50%_30%,#000,transparent)]"
      />
      <main className="relative w-full max-w-[400px]">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <Logo className="size-9" />
          <span className="text-[15px] font-medium text-fg">Sistema Financiero</span>
        </div>
        {children}
      </main>
    </div>
  )
}
