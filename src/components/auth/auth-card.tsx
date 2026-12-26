export function AuthCard({
  title,
  description,
  children,
}: {
  title: string
  description?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="panel-tint rounded-[18px] border border-border bg-surface px-6 pt-6 pb-6 shadow-pop">
      <h1 className="text-lg font-medium tracking-[-0.01em] text-fg">{title}</h1>
      {description && <p className="mt-1 text-[13px] text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}
