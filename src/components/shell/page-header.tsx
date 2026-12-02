export function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-5 px-5 pb-6 pt-8 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-12 lg:pt-12">
      <div className="max-w-2xl">
        {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
        <h1 className="text-[40px] sm:text-[52px]">{title}</h1>
        {intro ? <p className="mt-3 max-w-xl text-[16px] text-muted">{intro}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}

export function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`px-5 sm:px-8 lg:px-12 ${className}`}>{children}</section>;
}
