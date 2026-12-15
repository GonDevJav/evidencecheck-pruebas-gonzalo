import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CheckCircle2, Download, ExternalLink, Package } from "lucide-react";
import { evaluationQuery, vendorEvaluationsQuery, vendorHistoryQuery } from "@/lib/evaluations.functions";
import { articleLink, asMatch, asProductMatch, asPublicationStatus, PRODUCT_MATCH_LABEL, PUBLICATION_LABEL, cleanText, confidenceLevel, finalVerdict, formatDateTime, HISTORY_ACTION_LABEL, verdictLabel, MATCH_LABEL, statusLabel, VERDICTS, VERDICT_DOT, VERDICT_LABEL } from "@/lib/verdicts";
import { VerdictBadge } from "@/components/VerdictBadge";
import { EvaluationNotFound } from "@/components/EvaluationNotFound";
import { Disclaimer } from "@/components/Disclaimer";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/report/$id")({
  head: () => ({
    meta: [
      { title: "Informe final — EvidenceCheck AI" },
      { name: "description", content: "Informe de evaluación de la evidencia científica de un proveedor de IA diagnóstica." },
      { property: "og:title", content: "Informe final — EvidenceCheck AI" },
      { property: "og:description", content: "Informe de evaluación de la evidencia científica de un proveedor de IA diagnóstica." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context, params }) => {
    const ev = await context.queryClient.ensureQueryData(evaluationQuery(params.id)).catch(() => null);
    if (!ev) throw notFound();
    await context.queryClient.ensureQueryData(vendorEvaluationsQuery(ev.vendor_name));
    await context.queryClient.ensureQueryData(vendorHistoryQuery(ev.vendor_name)).catch(() => null);
  },
  component: Report,
  notFoundComponent: EvaluationNotFound,
  errorComponent: ({ error }: ErrorComponentProps) => <p className="py-16 text-center text-muted-foreground">{error instanceof Error ? error.message : "Algo ha fallado"}</p>,
});

function Report() {
  const { id } = Route.useParams();
  const { data: ev } = useSuspenseQuery(evaluationQuery(id));
  if (!ev) return <EvaluationNotFound />;
  return <VendorReport id={id} vendor={ev.vendor_name} />;
}

function VendorReport({ id, vendor }: { id: string; vendor: string }) {
  const { data: all } = useSuspenseQuery(vendorEvaluationsQuery(vendor));
  const { data: history } = useSuspenseQuery(vendorHistoryQuery(vendor));
  const items = all.filter((e) => e.status !== "pending");
  const products = [...new Set(all.map((e) => e.product_name))];
  const validated = items.filter((e) => e.status === "validated").length;
  const located = items.filter((e) => e.reference_match === "found").length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to="/results/$id" params={{ id }} className="text-sm text-primary hover:underline">← Volver a la evaluación</Link>
        <Button onClick={() => window.print()}><Download className="h-4 w-4" />Descargar informe PDF</Button>
      </div>

      <article className="space-y-8 rounded-xl border bg-card p-8 shadow-xs">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">EvidenceCheck AI · Informe final</p>
            <h1 className="mt-2 text-2xl font-semibold">{vendor}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Generado el {new Date().toLocaleDateString("es-ES")}</p>
          </div>
          <div className="text-right text-sm"><p className="text-muted-foreground">Herramientas evaluadas</p><p className="font-medium">{products.join(", ")}</p></div>
        </header>

        <section>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Package className="h-5 w-5 text-primary" />Datos del proveedor</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["Afirmaciones evaluadas", items.length], ["Referencias localizadas", `${located}/${items.length}`], ["Validadas por evaluador", `${validated}/${items.length}`], ["Herramientas", products.length]].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-muted p-3"><div className="text-xl font-semibold">{v}</div><div className="text-xs text-muted-foreground">{k}</div></div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            {VERDICTS.map((v) => (
              <span key={v} className="flex items-center gap-2"><span className={`h-3 w-3 rounded-full ${VERDICT_DOT[v]}`} />{VERDICT_LABEL[v]}: <strong>{items.filter((e) => finalVerdict(e) === v).length}</strong></span>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold">Afirmaciones evaluadas y resultados</h2>
          <div className="mt-3 space-y-4">
            {items.map((e, i) => {
              const match = asMatch(e.reference_match);
              const link = articleLink(e);
              const conf = confidenceLevel(e);
              const pub = asPublicationStatus(e.publication_status);
              const pm = asProductMatch(e.product_match);
              return (
                <div key={e.id} className="break-inside-avoid rounded-lg border p-5">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Afirmación {i + 1} · {e.product_name} · {statusLabel(e.status)}</p>
                      <p className="mt-1 font-medium">"{e.claim}"</p>
                    </div>
                    <VerdictBadge verdict={e.verdict} human_verdict={e.human_verdict} />
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-muted-foreground">Referencia citada</dt><dd>{e.reference}</dd></div>
                    <div>
                      <dt className="text-muted-foreground">Referencia verificada</dt>
                      <dd>{match ? MATCH_LABEL[match] : "—"}{e.article_title && <> — <em>{e.article_title}</em> ({e.journal ?? "—"}, {e.publication_year ?? "—"})</>}</dd>
                      {link && (
                        <dd className="mt-1">
                          <a href={link.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                            <ExternalLink className="h-3.5 w-3.5" />{link.label}
                          </a>
                          <span className="hidden print:inline"> ({link.href})</span>
                        </dd>
                      )}
                    </div>
                  </dl>
                  {(pub || pm || e.population || e.study_setting) && (
                    <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                      {pub && (
                        <div>
                          <dt className="text-muted-foreground">Estado de la publicación</dt>
                          <dd className={pub === "retracted" ? "font-medium text-destructive" : ""}>
                            {PUBLICATION_LABEL[pub]}{pub === "retracted" && e.retraction_date ? ` (${e.retraction_date})` : ""}{pub === "retracted" && e.retraction_note ? `. ${e.retraction_note}` : ""}
                          </dd>
                        </div>
                      )}
                      {pm && (
                        <div>
                          <dt className="text-muted-foreground">Coincidencia con el producto</dt>
                          <dd>{PRODUCT_MATCH_LABEL[pm]}{e.product_match_note ? `. ${cleanText(e.product_match_note)}` : ""}</dd>
                        </div>
                      )}
                      {e.population && (<div><dt className="text-muted-foreground">Población estudiada</dt><dd>{e.population}</dd></div>)}
                      {e.study_setting && (<div><dt className="text-muted-foreground">Contexto del estudio</dt><dd>{e.study_setting}</dd></div>)}
                    </dl>
                  )}
                  <p className="mt-3 text-sm"><span className="text-muted-foreground">Explicación: </span>{cleanText(e.rationale)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Nivel de confianza: <strong>{conf.level}</strong>. {conf.note}</p>
                  <div className="mt-3 rounded-md bg-brand-soft p-3 text-sm">
                    <p className="flex items-center gap-1.5 font-medium"><CheckCircle2 className="h-4 w-4 text-primary" />Observaciones del evaluador</p>
                    <p className="mt-1">{e.reviewer_comments ?? (e.status === "validated" ? "Resultado confirmado sin observaciones." : "Pendiente de validación humana.")}</p>
                  </div>
                  {(() => {
                    const h = history.filter((x) => x.evaluation_id === e.id);
                    if (h.length === 0) return null;
                    return (
                      <div className="mt-3 text-sm">
                        <p className="font-medium">Historial de modificaciones</p>
                        <ul className="mt-1 space-y-1 text-muted-foreground">
                          {h.map((x) => (
                            <li key={x.id}>
                              {formatDateTime(x.created_at)} · {HISTORY_ACTION_LABEL[x.action] ?? "Cambio"} · {x.action === "analyzed" ? "EvidenceCheck AI" : x.reviewer_name ?? "Evaluador sin identificar"}:{" "}
                              {x.previous_verdict ? `de ${verdictLabel(x.previous_verdict)} a ${verdictLabel(x.new_verdict)}` : verdictLabel(x.new_verdict)}
                              {x.comment ? ` — "${x.comment}"` : ""}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        </section>

        <Disclaimer />
        <p className="text-xs text-muted-foreground">EvidenceCheck AI no toma decisiones de compra ni realiza evaluaciones clínicas. Su función es apoyar al evaluador con información verificable.</p>
      </article>
    </div>
  );
}
