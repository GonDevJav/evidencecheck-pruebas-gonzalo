import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AlertTriangle, Building2, CheckCircle2, ChevronDown, Clock, FileSearch, FileText, Plus } from "lucide-react";
import { evaluationsQuery } from "@/lib/evaluations.functions";
import { VERDICTS, VERDICT_LABEL, VERDICT_DOT, finalVerdict, groupDossiers, hasAlert, type Dossier } from "@/lib/verdicts";
import { cn } from "@/lib/utils";
import { VerdictBadge, StatusBadge } from "@/components/VerdictBadge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Panel — EvidenceCheck AI" },
      { name: "description", content: "Resumen de proveedores de diagnóstico con IA evaluados, revisiones pendientes y estadísticas de evidencia." },
      { property: "og:title", content: "Panel — EvidenceCheck AI" },
      { property: "og:description", content: "Resumen de proveedores de diagnóstico con IA evaluados, revisiones pendientes y estadísticas de evidencia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(evaluationsQuery()),
  component: Dashboard,
});

function Dashboard() {
  const { data } = useSuspenseQuery(evaluationsQuery());
  const dossiers = groupDossiers(data);
  const [openKeys, setOpenKeys] = useState<Set<string>>(new Set());
  const toggle = (k: string) =>
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  const analyzed = data.filter((e) => e.status !== "pending");
  const pending = data.filter((e) => e.status !== "validated");
  const vendors = new Set(data.map((e) => e.vendor_name.toLowerCase())).size;
  const found = analyzed.filter((e) => e.reference_match === "found").length;
  const stats = [
    { label: "Proveedores evaluados", value: vendors, icon: Building2 },
    { label: "Análisis completados", value: analyzed.length, icon: CheckCircle2 },
    { label: "Pendientes de validar", value: pending.length, icon: Clock },
    { label: "Referencias localizadas", value: analyzed.length ? `${Math.round((found / analyzed.length) * 100)}%` : "—", icon: FileSearch },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Panel de evidencia</h1>
          <p className="mt-1 text-sm text-muted-foreground">Apoyo al comité para verificar si las referencias científicas respaldan las afirmaciones de los proveedores de IA diagnóstica.</p>
        </div>
        <Button asChild>
          <Link to="/new"><Plus className="h-4 w-4" />Nueva evaluación</Link>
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
          <div className="flex items-baseline justify-between gap-3 border-b px-5 py-4">
            <h2 className="font-semibold">Expedientes</h2>
            <p className="text-xs text-muted-foreground">Un expediente agrupa todas las afirmaciones de una herramienta de un proveedor</p>
          </div>
          {data.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">Aún no hay evaluaciones.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">Proveedor y herramienta</th>
                    <th className="px-3 py-3 font-medium">Última fecha</th>
                    <th className="px-3 py-3 font-medium">Afirmaciones</th>
                    <th className="px-3 py-3 font-medium">Alertas</th>
                    <th className="px-3 py-3 font-medium">Estado</th>
                    <th className="px-3 py-3"><span className="sr-only">Desplegar</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {dossiers.map((d) => (
                    <DossierRows key={d.key} d={d} open={openKeys.has(d.key)} onToggle={() => toggle(d.key)} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-xl border bg-card p-5 shadow-xs">
          <h2 className="font-semibold">Distribución de la evidencia</h2>
          <div className="mt-4 space-y-4">
            {VERDICTS.map((v) => {
              const n = analyzed.filter((e) => finalVerdict(e) === v).length;
              const pct = analyzed.length ? (n / analyzed.length) * 100 : 0;
              return (
                <div key={v}>
                  <div className="flex justify-between text-sm"><span className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${VERDICT_DOT[v]}`} />{VERDICT_LABEL[v]}</span><span className="font-medium">{n}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-muted"><div className={`h-2 rounded-full ${VERDICT_DOT[v]}`} style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function DossierRows({ d, open, onToggle }: { d: Dossier; open: boolean; onToggle: () => void }) {
  const reportId = d.items.find((e) => e.status !== "pending")?.id;
  return (
    <>
      <tr className="cursor-pointer hover:bg-muted/60" onClick={onToggle}>
        <td className="max-w-64 px-5 py-3">
          <div className="truncate font-medium text-foreground">{d.vendor_name}</div>
          <div className="truncate text-muted-foreground">{d.product_name}</div>
        </td>
        <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">{new Date(d.lastDate).toLocaleDateString("es-ES")}</td>
        <td className="px-3 py-3 font-medium">{d.items.length}</td>
        <td className="px-3 py-3">
          {d.alerts > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-caution/40 bg-caution/10 px-2.5 py-0.5 text-xs font-medium text-caution">
              <AlertTriangle className="h-3 w-3" />{d.alerts}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Ninguna</span>
          )}
        </td>
        <td className="px-3 py-3"><StatusBadge status={d.status} /></td>
        <td className="px-3 py-3 text-right">
          <button type="button" aria-expanded={open} aria-label={open ? "Ocultar afirmaciones" : "Ver afirmaciones"} className="rounded p-1 hover:bg-muted">
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
          </button>
        </td>
      </tr>
      {open && (
        <tr className="bg-muted/30">
          <td colSpan={6} className="px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm">
                <strong>{d.alerts}</strong> {d.alerts === 1 ? "afirmación requiere" : "afirmaciones requieren"} revisión · <strong>{d.pendingValidation}</strong> pendiente{d.pendingValidation === 1 ? "" : "s"} de validar
                {d.notAnalyzed > 0 && <> · <strong>{d.notAnalyzed}</strong> sin analizar</>}
              </p>
              {reportId && (
                <Link to="/report/$id" params={{ id: reportId }} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                  <FileText className="h-4 w-4" />Informe del proveedor
                </Link>
              )}
            </div>
            <ul className="mt-3 space-y-2">
              {d.items.map((e) => (
                <li key={e.id}>
                  <Link to="/results/$id" params={{ id: e.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border bg-card p-3 hover:border-primary">
                    <div className="min-w-0">
                      <p className="truncate">{e.claim}</p>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                        {new Date(e.created_at).toLocaleDateString("es-ES")} · <StatusBadge status={e.status} />
                        {hasAlert(e) && <span className="inline-flex items-center gap-1 text-caution"><AlertTriangle className="h-3 w-3" />Requiere revisión</span>}
                      </p>
                    </div>
                    {e.status === "pending" ? <span className="text-muted-foreground">—</span> : <VerdictBadge verdict={e.verdict} human_verdict={e.human_verdict} />}
                  </Link>
                </li>
              ))}
            </ul>
          </td>
        </tr>
      )}
    </>
  );
}
