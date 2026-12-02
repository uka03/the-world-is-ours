import { Photo } from "@/components/ui/photo";
import { Wordmark } from "@/components/shell/brand";
import { unsplash } from "@/lib/data/countries";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh bg-navy lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="relative hidden overflow-hidden lg:block">
        <Photo src={unsplash("photo-1446776811953-b23d57bd21aa", 2000)} alt="Earth from orbit at night" label="The world" className="ken-burns" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/20 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-ivory">
          <p className="font-display text-[56px] leading-[1]">195 countries.<br />10 years.<br /><span className="italic text-gold">One lifetime of memories.</span></p>
        </div>
      </div>
      <div className="flex flex-col bg-ivory px-6 py-8 sm:px-12">
        <Wordmark />
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">{children}</div>
      </div>
    </div>
  );
}
