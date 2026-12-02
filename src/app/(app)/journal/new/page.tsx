import { requireWorkspace } from "@/lib/server/auth";
import { getCountries } from "@/lib/server/queries";
import { PageHeader } from "@/components/shell/page-header";
import { EntryForm } from "../entry-form";

export const metadata = { title: "New entry · Travel Journal" };

export default async function NewEntryPage() {
  await requireWorkspace();
  const countries = await getCountries();
  return (
    <>
      <PageHeader eyebrow="Travel Journal" title="Today, in our words" />
      <div className="max-w-3xl px-5 pb-16 sm:px-8 lg:px-12">
        <EntryForm countries={countries.map((c) => ({ iso3: c.iso3, name: c.name, flag: c.flag }))} defaults={{ date: new Date().toISOString().slice(0, 10), title: "", body: "", iso3: "", locationName: "", lat: "", lng: "", mood: "PEACEFUL", isFavorite: false }} />
      </div>
    </>
  );
}
