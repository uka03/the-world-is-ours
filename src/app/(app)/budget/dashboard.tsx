"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Plus, Pencil, Trash2, RefreshCw, ArrowRightLeft, Settings2 } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { CountrySelect, type CountryOption } from "@/components/catalog/country-select";
import { BUDGET_CATEGORIES, CATEGORY_LABEL, formatMinor, formatMoney, minorDigits, perPerson as splitTwo, type BudgetCategory } from "@/lib/domain/money";
import { deleteExpense, refreshRates, saveBudget, saveExpense, saveRate } from "@/app/actions/budget";
import { cn, fmtDate } from "@/lib/utils";

type Expense = { id: string; date: string; description: string; category: BudgetCategory; amountMinor: number; currency: string; usdCents: number; country: CountryOption | null; paidBy: { id: string; name: string } | null; split: "SHARED" | "PERSONAL" };
type Rate = { currency: string; perUsd: number; updatedAt: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const usd = (c: number, compact = false) => formatMoney(c, "USD", { compact });

export function BudgetDashboard(props: {
  budget: { min: number; max: number; target: number; plannedMonthly: number };
  planned: Record<BudgetCategory, number>;
  actual: Record<BudgetCategory, number>;
  forecast: { spentCents: number; monthsElapsed: number; monthsRemaining: number; runRateCents: number; forecastCents: number };
  monthly: { month: string; cents: number }[];
  years: { label: string; cents: number; planned: number }[];
  perCountry: { name: string; flag: string; cents: number }[];
  perPerson: { name: string; paid: number; personal: number }[];
  sharedTotal: number;
  members: { id: string; name: string }[];
  countries: CountryOption[];
  rates: Rate[];
  expenses: Expense[];
}) {
  const { budget, planned, actual, forecast, monthly, years, perCountry, perPerson, sharedTotal, members, countries, rates, expenses } = props;
  const router = useRouter();
  const [, start] = useTransition();
  const [editing, setEditing] = useState<Expense | "new" | null>(null);
  const [settings, setSettings] = useState(false);
  const [catFilter, setCatFilter] = useState<BudgetCategory | "ALL">("ALL");
  const [rateMsg, setRateMsg] = useState<string | null>(null);
  const [visible, setVisible] = useState(15);

  const remaining = budget.target - forecast.spentCents;
  const overForecast = forecast.forecastCents > budget.target;
  const chartData = monthly.map((m) => ({ label: `${MONTHS[+m.month.slice(5) - 1]} ${m.month.slice(2, 4)}`, value: Math.round(m.cents / 100) }));
  const list = useMemo(() => expenses.filter((e) => catFilter === "ALL" || e.category === catFilter), [expenses, catFilter]);
  const maxCat = Math.max(...BUDGET_CATEGORIES.map((c) => Math.max(planned[c], actual[c])), 1);
  const [a, b] = splitTwo(sharedTotal);

  return (
    <div className="space-y-12 px-5 pb-16 sm:px-8 lg:px-12">
      {/* KPIs */}
      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-[6px] border border-sand bg-sand lg:grid-cols-5">
        {[
          { k: "Plan for 10 years", v: usd(budget.target), s: `range ${usd(budget.min, true)}–${usd(budget.max, true)}` },
          { k: "Spent so far", v: usd(forecast.spentCents), s: `${((forecast.spentCents / Math.max(budget.target, 1)) * 100).toFixed(1)}% of plan` },
          { k: "Remaining", v: usd(remaining), s: `${usd(Math.round(remaining / Math.max(1, forecast.monthsRemaining)))} per month left` },
          { k: "Monthly plan", v: usd(budget.plannedMonthly), s: `${usd(Math.round(budget.plannedMonthly / 2))} per person` },
          { k: "10-year forecast", v: usd(forecast.forecastCents), s: overForecast ? `${usd(forecast.forecastCents - budget.target)} over plan` : `${usd(budget.target - forecast.forecastCents)} under plan`, warn: overForecast },
        ].map((x, i) => (
          <div key={x.k} className={cn("bg-white p-5", i === 4 && "col-span-2 lg:col-span-1")}>
            <div className="text-[13px] text-muted">{x.k}</div>
            <div className="num mt-1 text-[clamp(26px,3vw,36px)] leading-none">{x.v}</div>
            <div className={cn("mt-1.5 text-[13px]", x.warn ? "text-[#a8442a]" : "text-muted")}>{x.s}</div>
          </div>
        ))}
      </section>
      <p className="-mt-8 text-[13px] text-muted">Forecast = spent so far + {forecast.monthsRemaining} remaining months × {forecast.monthsElapsed >= 3 ? "our actual monthly run-rate" : "the monthly plan (until three months of journey data exist)"} of {usd(forecast.runRateCents)}.</p>

      <div className="flex flex-wrap gap-2">
        <button onClick={() => setEditing("new")} className="btn-gold"><Plus className="size-4" /> Add expense</button>
        <button onClick={() => setSettings(true)} className="btn-ghost"><Settings2 className="size-4" /> Edit budget &amp; categories</button>
      </div>

      {/* Monthly + categories */}
      <section className="grid gap-10 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div>
          <h2 className="text-[28px]">Monthly spending</h2>
          <p className="text-[14px] text-muted">Last 24 months with spending. The line is the monthly plan of {usd(budget.plannedMonthly)}.</p>
          <div className="mt-4 h-[300px]">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#E6DED0" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#5B6672" }} interval="preserveStartEnd" />
                  <YAxis tickLine={false} axisLine={false} width={56} tick={{ fontSize: 12, fill: "#5B6672" }} tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
                  <Tooltip cursor={{ fill: "#F7F5EF" }} formatter={(v) => [`$${Number(v).toLocaleString()}`, "Spent"]} contentStyle={{ borderRadius: 4, border: "1px solid #E6DED0", fontSize: 13 }} />
                  <ReferenceLine y={budget.plannedMonthly / 100} stroke="#101C2C" strokeDasharray="4 4" />
                  <Bar dataKey="value" fill="#C7A66A" radius={[2, 2, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="grid h-full place-items-center text-muted">No expenses yet.</p>}
          </div>
        </div>
        <div>
          <h2 className="text-[28px]">Planned vs actual</h2>
          <p className="text-[14px] text-muted">Navy is the 10-year allocation, gold is spent.</p>
          <ul className="mt-4 space-y-3">
            {BUDGET_CATEGORIES.map((c) => (
              <li key={c}>
                <button onClick={() => setCatFilter(catFilter === c ? "ALL" : c)} className="w-full text-left">
                  <div className="flex justify-between text-[13px]"><span className={cn("font-semibold", catFilter === c && "text-gold-deep")}>{CATEGORY_LABEL[c]}</span><span className="tabular-nums text-muted">{usd(actual[c], true)} / {usd(planned[c], true)}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-sand/60"><div className="h-full rounded-full bg-navy" style={{ width: `${(planned[c] / maxCat) * 100}%` }} /></div>
                  <div className="mt-0.5 h-1.5 rounded-full"><div className={cn("h-full rounded-full", actual[c] > planned[c] ? "bg-[#c4583a]" : "bg-gold")} style={{ width: `${Math.max(actual[c] ? 0.8 : 0, (actual[c] / maxCat) * 100)}%` }} /></div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Years / countries / people */}
      <section className="grid gap-10 lg:grid-cols-3">
        <div>
          <h2 className="text-[24px]">By journey year</h2>
          <table className="mt-3 w-full text-[14px]">
            <thead><tr className="text-left text-[12px] text-muted"><th className="py-1 font-medium">Year</th><th className="py-1 text-right font-medium">Spent</th><th className="py-1 text-right font-medium">Plan</th></tr></thead>
            <tbody className="divide-y divide-sand">
              {years.map((y) => <tr key={y.label}><td className="py-2">{y.label}</td><td className="py-2 text-right tabular-nums">{usd(y.cents)}</td><td className="py-2 text-right tabular-nums text-muted">{y.planned ? usd(y.planned, true) : "—"}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div>
          <h2 className="text-[24px]">Cost per country</h2>
          {perCountry.length ? (
            <ul className="mt-3 divide-y divide-sand text-[14px]">
              {perCountry.slice(0, 10).map((c) => <li key={c.name} className="flex justify-between py-2"><span>{c.flag} {c.name}</span><span className="tabular-nums">{usd(c.cents)}</span></li>)}
            </ul>
          ) : <p className="mt-3 text-[14px] text-muted">Tag expenses with a country to see this.</p>}
        </div>
        <div>
          <h2 className="text-[24px]">Cost per person</h2>
          <ul className="mt-3 divide-y divide-sand text-[14px]">
            {perPerson.map((p, i) => (
              <li key={p.name} className="py-2">
                <div className="flex justify-between"><span className="font-semibold">{p.name}</span><span className="tabular-nums">paid {usd(p.paid)}</span></div>
                <div className="flex justify-between text-[13px] text-muted"><span>Fair share of shared costs</span><span className="tabular-nums">{usd(i === 0 ? a : b)}</span></div>
                {p.personal ? <div className="flex justify-between text-[13px] text-muted"><span>Personal spending</span><span className="tabular-nums">{usd(p.personal)}</span></div> : null}
              </li>
            ))}
          </ul>
          {perPerson.length === 2 ? (() => {
            const net = (perPerson[0].paid - perPerson[0].personal) - a;
            return <p className="mt-3 rounded-[4px] bg-ivory p-3 text-[14px]">{Math.abs(net) < 100 ? "You're even." : `${net > 0 ? perPerson[1].name : perPerson[0].name} owes ${net > 0 ? perPerson[0].name : perPerson[1].name} ${usd(Math.abs(net))} to even out shared costs.`}</p>;
          })() : null}
        </div>
      </section>

      {/* Expenses */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[28px]">Expense history</h2>
            <p className="text-[14px] text-muted">{list.length} expenses{catFilter !== "ALL" ? ` in ${CATEGORY_LABEL[catFilter]}` : ""} · {usd(list.reduce((s, e) => s + e.usdCents, 0))}</p>
          </div>
          <label className="sr-only" htmlFor="catf">Category</label>
          <select id="catf" value={catFilter} onChange={(e) => setCatFilter(e.target.value as BudgetCategory | "ALL")} className="field w-auto">
            <option value="ALL">All categories</option>
            {BUDGET_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-[14px]">
            <thead><tr className="border-b border-sand text-left text-[12px] text-muted"><th className="py-2 font-medium">Date</th><th className="py-2 font-medium">Description</th><th className="py-2 font-medium">Category</th><th className="py-2 font-medium">Paid by</th><th className="py-2 text-right font-medium">Amount</th><th className="py-2 text-right font-medium">USD</th><th className="w-20" /></tr></thead>
            <tbody className="divide-y divide-sand">
              {list.slice(0, visible).map((e) => (
                <tr key={e.id} className="group">
                  <td className="whitespace-nowrap py-2.5 text-muted">{fmtDate(e.date, "long")}</td>
                  <td className="py-2.5">{e.description}{e.country ? <span className="text-muted"> · {e.country.flag} {e.country.name}</span> : null}</td>
                  <td className="py-2.5 text-muted">{CATEGORY_LABEL[e.category]}</td>
                  <td className="py-2.5 text-muted">{e.paidBy?.name ?? "—"}{e.split === "PERSONAL" ? " (personal)" : ""}</td>
                  <td className="whitespace-nowrap py-2.5 text-right tabular-nums">{formatMinor(e.amountMinor, e.currency)}</td>
                  <td className="whitespace-nowrap py-2.5 text-right font-semibold tabular-nums">{usd(e.usdCents)}</td>
                  <td className="py-2.5 text-right">
                    <button onClick={() => setEditing(e)} className="p-1.5 text-muted hover:text-ink" aria-label="Edit"><Pencil className="size-4" /></button>
                    <button onClick={() => { if (confirm(`Delete “${e.description}”?`)) start(async () => { await deleteExpense(e.id); router.refresh(); }); }} className="p-1.5 text-muted hover:text-[#a8442a]" aria-label="Delete"><Trash2 className="size-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.length > visible ? <button onClick={() => setVisible((v) => v + 30)} className="btn-ghost mt-4">Show more</button> : null}
      </section>

      {/* Currencies */}
      <section className="grid gap-10 lg:grid-cols-2">
        <Converter rates={rates} />
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-[28px]">Exchange rates</h2>
            <button onClick={() => start(async () => { const r = await refreshRates(); setRateMsg(r.ok ? `Updated ${r.updated} rates from the ECB reference feed.` : r.error ?? "Failed"); router.refresh(); })} className="btn-ghost"><RefreshCw className="size-4" /> Refresh</button>
          </div>
          {rateMsg ? <p className="mt-2 text-[13px] text-muted">{rateMsg}</p> : null}
          <p className="mt-1 text-[13px] text-muted">Units per 1 USD. Expenses keep the rate used when they were entered.</p>
          <div className="mt-3 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
            {rates.map((r) => <div key={r.currency} className="flex justify-between border-b border-sand py-1.5 text-[14px]"><span className="font-semibold">{r.currency}</span><span className="tabular-nums text-muted">{r.perUsd.toLocaleString("en-US", { maximumFractionDigits: 4 })}</span></div>)}
          </div>
          <ActionForm action={saveRate} resetOnSuccess onSuccess={() => router.refresh()} className="mt-4 flex flex-wrap items-end gap-2">
            <Field label="Currency" name="rate-cur"><input id="rate-cur" name="currency" maxLength={3} required className="field w-24 uppercase" placeholder="EUR" /></Field>
            <Field label="Per 1 USD" name="rate-val"><input id="rate-val" name="perUsd" type="number" step="any" min="0" required className="field w-36" /></Field>
            <Submit variant="navy">Save rate</Submit>
          </ActionForm>
        </div>
      </section>

      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)} title={editing === "new" ? "Add expense" : "Edit expense"}>
        {editing ? (
          <ActionForm action={saveExpense} onSuccess={() => { setEditing(null); router.refresh(); }} className="space-y-4">
            {editing !== "new" ? <input type="hidden" name="id" value={editing.id} /> : null}
            <Field label="Description" name="description"><input id="description" name="description" required defaultValue={editing === "new" ? "" : editing.description} className="field" /></Field>
            <div className="grid grid-cols-[1fr_110px] gap-3">
              <Field label="Amount" name="amount"><input id="amount" name="amount" type="number" step="any" min="0" required defaultValue={editing === "new" ? "" : editing.amountMinor / 10 ** minorDigits(editing.currency)} className="field" /></Field>
              <Field label="Currency" name="currency">
                <select id="currency" name="currency" defaultValue={editing === "new" ? "USD" : editing.currency} className="field">
                  <option value="USD">USD</option>
                  {rates.map((r) => <option key={r.currency} value={r.currency}>{r.currency}</option>)}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date" name="date"><input id="date" name="date" type="date" required defaultValue={editing === "new" ? new Date().toISOString().slice(0, 10) : editing.date} className="field" /></Field>
              <Field label="Category" name="category"><select id="category" name="category" defaultValue={editing === "new" ? "FOOD" : editing.category} className="field">{BUDGET_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select></Field>
              <Field label="Paid by" name="paidById"><select id="paidById" name="paidById" defaultValue={editing === "new" ? members[0]?.id : editing.paidBy?.id ?? ""} className="field">{members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
              <Field label="Split" name="split"><select id="split" name="split" defaultValue={editing === "new" ? "SHARED" : editing.split} className="field"><option value="SHARED">Shared 50/50</option><option value="PERSONAL">Personal</option></select></Field>
            </div>
            <Field label="Country" name="iso3"><CountrySelect countries={countries} defaultValue={editing === "new" ? "" : editing.country?.iso3 ?? ""} /></Field>
            <Submit>{editing === "new" ? "Add expense" : "Save changes"}</Submit>
          </ActionForm>
        ) : null}
      </Dialog>

      <Dialog wide open={settings} onOpenChange={setSettings} title="Budget & categories" description="Whole US dollars for the full ten years, for two.">
        <ActionForm action={saveBudget} onSuccess={() => { setSettings(false); router.refresh(); }} className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Minimum" name="totalMin"><input id="totalMin" name="totalMin" type="number" min={0} defaultValue={budget.min / 100} className="field" /></Field>
            <Field label="Target" name="target"><input id="target" name="target" type="number" min={0} defaultValue={budget.target / 100} className="field" /></Field>
            <Field label="Maximum" name="totalMax"><input id="totalMax" name="totalMax" type="number" min={0} defaultValue={budget.max / 100} className="field" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {BUDGET_CATEGORIES.map((c) => <Field key={c} label={CATEGORY_LABEL[c]} name={`alloc_${c}`}><input id={`alloc_${c}`} name={`alloc_${c}`} type="number" min={0} defaultValue={planned[c] / 100} className="field" /></Field>)}
          </div>
          <Submit>Save budget</Submit>
        </ActionForm>
      </Dialog>
    </div>
  );
}

function Converter({ rates }: { rates: Rate[] }) {
  const [amount, setAmount] = useState(100);
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState(rates.find((r) => r.currency === "EUR")?.currency ?? rates[0]?.currency ?? "USD");
  const per = (c: string) => (c === "USD" ? 1 : rates.find((r) => r.currency === c)?.perUsd ?? NaN);
  const result = (amount / per(from)) * per(to);
  const codes = ["USD", ...rates.map((r) => r.currency)];
  return (
    <div>
      <h2 className="text-[28px]">Currency converter</h2>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_100px] gap-2">
        <label className="sr-only" htmlFor="cv-amt">Amount</label>
        <input id="cv-amt" type="number" min={0} value={amount} onChange={(e) => setAmount(+e.target.value)} className="field" />
        <label className="sr-only" htmlFor="cv-from">From</label>
        <select id="cv-from" value={from} onChange={(e) => setFrom(e.target.value)} className="field">{codes.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <button onClick={() => { setFrom(to); setTo(from); }} className="my-2 flex items-center gap-1.5 text-[13px] font-semibold text-gold-deep"><ArrowRightLeft className="size-4" /> Swap</button>
      <div className="grid grid-cols-[minmax(0,1fr)_100px] items-center gap-2">
        <output className="num block truncate text-[40px] leading-none" htmlFor="cv-amt cv-from cv-to">{Number.isFinite(result) ? result.toLocaleString("en-US", { maximumFractionDigits: minorDigits(to) }) : "—"}</output>
        <label className="sr-only" htmlFor="cv-to">To</label>
        <select id="cv-to" value={to} onChange={(e) => setTo(e.target.value)} className="field">{codes.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <p className="mt-3 text-[13px] text-muted">That&apos;s {Number.isFinite(result) ? formatMoney(Math.round((amount / per(from)) * 100)) : "—"} in USD, or {Number.isFinite(result) ? formatMoney(Math.round((amount / per(from)) * 50)) : "—"} each.</p>
    </div>
  );
}
