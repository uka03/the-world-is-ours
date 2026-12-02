export type CountryOption = { iso3: string; name: string; flag: string };

export function CountrySelect({ countries, name = "iso3", id = "iso3", defaultValue, required, allowEmpty = true }: { countries: CountryOption[]; name?: string; id?: string; defaultValue?: string; required?: boolean; allowEmpty?: boolean }) {
  return (
    <select id={id} name={name} defaultValue={defaultValue ?? ""} required={required} className="field">
      {allowEmpty ? <option value="">{required ? "Choose a country" : "No specific country"}</option> : null}
      {countries.map((c) => <option key={c.iso3} value={c.iso3}>{c.flag} {c.name}</option>)}
    </select>
  );
}
