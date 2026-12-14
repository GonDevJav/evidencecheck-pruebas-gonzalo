import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Building2, CheckCircle2, Clock, FileSearch, Plus } from "lucide-react";
import { evaluationsQuery } from "@/lib/evaluations.functions";
import { VERDICTS, VERDICT_LABEL } from "@/lib/verdicts";
import { VerdictBadge } from "@/components/VerdictBadge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — EvidenceCheck AI" },
      { name: "description", content: "Overview of evaluated AI diagnostic vendors, pending reviews and evidence statistics." },
      { property: "og:title", content: "Dashboard — EvidenceCheck AI" },
      { property: "og:description", content: "Overview of evaluated AI diagnostic vendors, pending reviews and evidence statistics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(evaluationsQuery()),
  component: Dashboard,
});

function Dashboard() {
  const { data } = useSuspenseQuery(evaluationsQuery());
  const analyzed = data.filter((e) => e.status === "analyzed");
  const pending = data.filter((e) => e.status !== "analyzed");
  const vendors = new Set(data.map((e) => e.vendor_name.toLowerCase())).size;
  const found = analyzed.filter((e) => e.reference_found).length;
  const stats = [
    { label: "Vendors evaluated", value: vendors, icon: Building2 },
    { label: "Completed analyses", value: analyzed.length, icon: CheckCircle2 },
    { label: "Pending reviews", value: pending.length, icon: Clock },
    { label: "References verified", value: analyzed.length ? `${Math.round((found / analyzed.length) * 100)}%` : "—", icon: FileSearch },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Evidence dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Verification of scientific claims made by AI diagnostic software vendors.</p>
        </div>
        <Button asChild>
          <Link to="/new"><Plus className="h-4 w-4" />New evaluation</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-5 shadow-xs">
            <s.icon className="h-5 w-5 text-primary" />
            <div className="mt-3 text-3xl font-semibold">{s.value}</div>
            <div className="text-sm text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border bg-card shadow-xs lg:col-span-2">
          <h2 className="border-b px-5 py-4 font-semibold">Evaluations</h2>
          {data.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">No evaluations yet.</p>
          ) : (
            <ul className="divide-y">
              {data.map((e) => (
                <li key={e.id}>
                  <Link to="/results/$id" params={{ id: e.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-4 hover:bg-muted">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{e.vendor_name} · {e.product_name}</div>
                      <div className="truncate text-sm text-muted-foreground">{e.claim}</div>
                    </div>
                    <VerdictBadge verdict={e.verdict} status={e.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border bg-card p-5 shadow-xs">
          <h2 className="font-semibold">Evidence breakdown</h2>
          <div className="mt-4 space-y-4">
            {VERDICTS.map((v) => {
              const n = analyzed.filter((e) => e.verdict === v).length;
              const pct = analyzed.length ? (n / analyzed.length) * 100 : 0;
              return (
                <div key={v}>
                  <div className="flex justify-between text-sm"><span>{VERDICT_LABEL[v]}</span><span className="font-medium">{n}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
