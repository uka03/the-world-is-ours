import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireWorkspace } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { loadCountry } from "@/app/actions/countries";
import { Photo } from "@/components/ui/photo";
import { CountryPageClient } from "./client";

export default async function CountryPage({ params }: { params: Promise<{ iso3: string }> }) {
  const { iso3 } = await params;
  const { user } = await requireWorkspace();
  const code = iso3.toUpperCase();
  if (!/^[A-Z]{3}$/.test(code) || !(await db.country.findUnique({ where: { iso3: code }, select: { id: true } }))) notFound();
  const detail = await loadCountry(code);
  const hero = detail.destinations.find((d) => d.imageUrl)?.imageUrl;
  return (
    <div>
      <section className="relative h-[42svh] min-h-[300px] overflow-hidden bg-ocean text-ivory">
        <Photo src={hero} alt={detail.name} label="" seed={detail.name} priority />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 px-5 pb-8 sm:px-8 lg:px-12">
          <Link href="/countries" className="mb-4 inline-flex items-center gap-1.5 text-[14px] text-ivory/75 hover:text-gold"><ArrowLeft className="size-4" /> All countries</Link>
          <h1 className="flex items-center gap-4 text-[clamp(44px,7vw,88px)]"><span className="text-[0.8em]">{detail.flag}</span>{detail.name}</h1>
          <p className="mt-1 text-ivory/70">{detail.capital} · {detail.continent}</p>
        </div>
      </section>
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <CountryPageClient detail={detail} myName={user.name} />
      </div>
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ iso3: string }> }) {
  const { iso3 } = await params;
  const c = await db.country.findUnique({ where: { iso3: iso3.toUpperCase() }, select: { name: true } });
  return { title: `${c?.name ?? "Country"} · The World Is Ours` };
}
