"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import * as D from "@radix-ui/react-dialog";
import { Menu, X, LogOut } from "lucide-react";
import { NAV } from "./nav";
import { Wordmark } from "./brand";
import { cn } from "@/lib/utils";
import { logout } from "@/app/actions/auth";

type Member = { id: string; name: string; avatarUrl: string | null };

export function AppShell({ children, members, workspaceName, visited }: { children: React.ReactNode; members: Member[]; workspaceName: string; visited: number }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(href + "/");

  const links = (onNav?: () => void) => (
    <nav className="flex flex-col gap-0.5" aria-label="Main">
      {NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNav}
          aria-current={active(href) ? "page" : undefined}
          className={cn(
            "group flex items-center gap-3 rounded-[4px] px-3 py-2.5 text-[14px] text-ivory/70 transition hover:bg-white/5 hover:text-ivory",
            active(href) && "bg-white/[0.07] text-ivory",
          )}
        >
          <Icon className={cn("size-[18px] shrink-0 text-ivory/45 group-hover:text-gold", active(href) && "text-gold")} strokeWidth={1.6} />
          {label}
        </Link>
      ))}
    </nav>
  );

  const footer = (
    <div className="mt-auto border-t border-white/10 pt-5">
      <div className="flex items-center gap-3">
        <div className="flex -space-x-2">
          {members.map((m) => (
            <Avatar key={m.id} name={m.name} src={m.avatarUrl} className="size-9 ring-2 ring-navy" />
          ))}
        </div>
        <div className="min-w-0">
          <div className="truncate text-[14px] text-ivory">{workspaceName}</div>
          <div className="text-[13px] text-ivory/50">{visited} of 195 countries</div>
        </div>
      </div>
      <form action={logout} className="mt-4">
        <button className="flex items-center gap-2 text-[13px] text-ivory/50 hover:text-gold">
          <LogOut className="size-4" /> Sign out
        </button>
      </form>
    </div>
  );

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh flex-col bg-navy px-4 py-6 lg:flex">
        <Link href="/overview" className="mb-8 px-2">
          <Wordmark light />
        </Link>
        {links()}
        {footer}
      </aside>

      {/* Mobile / tablet top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between bg-navy px-4 py-3 lg:hidden">
        <Link href="/overview"><Wordmark light /></Link>
        <D.Root open={open} onOpenChange={setOpen}>
          <D.Trigger className="grid size-11 place-items-center rounded-full text-ivory" aria-label="Open menu">
            <Menu className="size-6" />
          </D.Trigger>
          <D.Portal>
            <D.Overlay className="fixed inset-0 z-50 bg-navy/60" />
            <D.Content className="fixed inset-y-0 right-0 z-50 flex w-[86vw] max-w-[320px] flex-col bg-navy px-4 py-5">
              <D.Title className="sr-only">Menu</D.Title>
              <D.Description className="sr-only">Main navigation</D.Description>
              <div className="mb-6 flex justify-end">
                <D.Close className="grid size-11 place-items-center rounded-full text-ivory" aria-label="Close menu"><X className="size-6" /></D.Close>
              </div>
              {links(() => setOpen(false))}
              {footer}
            </D.Content>
          </D.Portal>
        </D.Root>
      </header>

      <main className="min-w-0 pb-24 lg:pb-0">{children}</main>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-sand bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Quick">
        {NAV.filter((n) => n.mobile).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px] text-muted", active(href) && "text-navy")}>
            <Icon className={cn("size-5", active(href) && "text-gold-deep")} strokeWidth={1.7} />
            {label.replace("World ", "")}
          </Link>
        ))}
        <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-1 py-2.5 text-[11px] text-muted">
          <Menu className="size-5" strokeWidth={1.7} /> More
        </button>
      </nav>
    </div>
  );
}

export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  const [failed, setFailed] = useState(!src);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);
  return !failed ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} src={src!} alt={name} onError={() => setFailed(true)} className={cn("rounded-full object-cover", className)} />
  ) : (
    <span aria-label={name} className={cn("grid place-items-center rounded-full bg-gold font-display text-lg text-navy", className)}>{name.slice(0, 1)}</span>
  );
}
