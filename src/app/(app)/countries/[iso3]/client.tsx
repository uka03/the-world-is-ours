"use client";
import { useRouter } from "next/navigation";
import { CountryPanel } from "@/components/country/country-panel";
import type { CountryDetail } from "@/app/actions/countries";

export function CountryPageClient({ detail, myName }: { detail: CountryDetail; myName: string }) {
  const router = useRouter();
  return <CountryPanel key={`${detail.status}-${detail.media.length}`} detail={detail} myName={myName} onChanged={() => router.refresh()} />;
}
