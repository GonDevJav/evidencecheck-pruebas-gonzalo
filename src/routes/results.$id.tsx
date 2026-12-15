import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { AlertTriangle, BookOpen, CheckCircle2, ExternalLink, FileText, History, Loader2, Quote, Scale, UserCheck, XCircle } from "lucide-react";
import { evaluationQuery, historyQuery, runAnalysis, saveValidation } from "@/lib/evaluations.functions";
import { articleLink, asMatch, asProductMatch, asPublicationStatus, asVerdict, PRODUCT_MATCH_LABEL, PRODUCT_MATCH_WARNING, PUBLICATION_CLASS, PUBLICATION_LABEL, cleanText, confidenceLevel, formatDateTime, HISTORY_ACTION_LABEL, isParaphrase, MATCH_LABEL, verdictLabel, VERDICTS, VERDICT_DOT, VERDICT_LABEL, type Evaluation, type Verdict } from "@/lib/verdicts";
import { VerdictBadge, StatusBadge } from "@/components/VerdictBadge";
import { EvaluationNotFound } from "@/components/EvaluationNotFound";
import { Disclaimer } from "@/components/Disclaimer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/results/$id")({
  head: () => ({
    meta: [
      { title: "Análisis de la referencia — EvidenceCheck AI" },
      { name: "description", content: "Verificación de la referencia, resultado y validación humana." },
      { property: "og:title", content: "Análisis de la referencia — EvidenceCheck AI" },
      { property: "og:description", content: "Verificación de la referencia, resultado y validación humana." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context, params }) => {
    const ev = await context.queryClient.ensureQueryData(evaluationQuery(params.id)).catch(() => null);
    if (!ev) throw notFound();
    await context.queryClient.ensureQueryData(historyQuery(params.id)).catch(() => null);
  },
  component: Results,
  notFoundComponent: EvaluationNotFound,
  errorComponent: ({ error }: ErrorComponentProps) => <p className="py-16 text-center text-muted-foreground">{error instanceof Error ? error.message : "Algo ha fallado"}</p>,
});

function Card({ title, icon, step, children }: { title: string; icon: ReactNode; step: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-6 shadow-xs">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-primary">{icon}</span>
        <div><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{step}</p><h2 className="font-semibold">{title}</h2></div>
      </div>
      {children}
    </section>
  );
}

function Results() {
  const { id } = Route.useParams();
  const { data: ev } = useSuspenseQuery(evaluationQuery(id));
  const qc = useQueryClient();
  const analyze = useServerFn(runAnalysis);
  const m = useMutation({
    mutationFn: () => analyze({ data: { id } }),
    onSuccess: async (r) => { if (!r.ok) toast.error(r.error); await qc.invalidateQueries({ queryKey: ["evaluations"] }); },
  });
  if (!ev) return <EvaluationNotFound />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2"><p className="text-sm font-medium text-primary">Evaluación</p><StatusBadge status={ev.status} /></div>
          <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{ev.vendor_name} · {ev.product_name}</h1>
        </div>
        {ev.status !== "pending" && (
          <Button asChild><Link to="/report/$id" params={{ id }}><FileText className="h-4 w-4" />Informe final</Link></Button>
        )}
      </div>

      <section className="grid gap-4 rounded-xl border bg-card p-6 shadow-xs md:grid-cols-2">
        <div><h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Afirmación del proveedor</h2><p className="mt-2 text-lg">"{ev.claim}"</p></div>
        <div><h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Referencia citada</h2><p className="mt-2 text-sm">{ev.reference}</p></div>
      </section>

      {ev.status === "pending" ? (
        <section className="rounded-xl border bg-card p-8 text-center shadow-xs">
          <p className="text-muted-foreground">Esta evaluación aún no se ha analizado.</p>
          <Button className="mt-4" onClick={() => m.mutate()} disabled={m.isPending}>
            {m.isPending ? (<><Loader2 className="h-4 w-4 animate-spin" />Analizando…</>) : "Analizar"}
          </Button>
        </section>
      ) : (
        <>
          <Analysis ev={ev} />
          <ResultCard ev={ev} />
          <Validation key={ev.validated_at ?? "none"} ev={ev} />
          <HistoryCard id={ev.id} />
        </>
      )}
    </div>
  );
}

function Analysis({ ev }: { ev: Evaluation }) {
  const match = asMatch(ev.reference_match) ?? (ev.reference_found ? "found" : "not_found");
  const icon = match === "found" ? <CheckCircle2 className="h-5 w-5 text-success" /> : match === "partial" ? <AlertTriangle className="h-5 w-5 text-caution" /> : <XCircle className="h-5 w-5 text-destructive" />;
  const link = articleLink(ev);
  const excerpt = cleanText(ev.excerpt);
  const paraphrase = isParaphrase(ev.excerpt);
  const rows: [string, string | number | null][] = [
    ["Título", ev.article_title], ["Autores", ev.authors], ["Año", ev.publication_year], ["Revista", ev.journal], ["Tipo de estudio", ev.study_type], ["Tamaño muestral", ev.sample_size],
    ["Población estudiada", ev.population ?? null], ["Contexto del estudio", ev.study_setting ?? null],
  ];
  const pub = asPublicationStatus(ev.publication_status);
  const pm = asProductMatch(ev.product_match);
  return (
    <Card step="Paso 1" title="Análisis de la referencia" icon={<BookOpen className="h-5 w-5" />}>
      <h3 className="text-sm font-semibold text-muted-foreground">Verificación de existencia</h3>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        {(["found", "partial", "not_found"] as const).map((k) => (
          <div key={k} className={cn("flex items-center gap-2 rounded-lg border p-3 text-sm", k === match ? "border-primary bg-brand-soft font-semibold" : "text-muted-foreground opacity-60")}>
            {k === match ? icon : <span className="h-5 w-5 rounded-full border" />}{MATCH_LABEL[k]}
          </div>
        ))}
      </div>
      {match === "not_found" && (
        <div className="mt-4 flex gap-3 rounded-lg border border-caution/40 bg-caution/10 p-4 text-sm">
          <AlertTriangle className="h-5 w-5 shrink-0 text-caution" />
          <div className="space-y-1">
            <p className="font-semibold">No se ha localizado esta referencia en las fuentes consultadas.</p>
            <p>Esto no significa necesariamente que sea inventada. Puede deberse a un error en la cita (título, autores, revista o año), a que el artículo no esté indexado en PubMed o a que la referencia no exista.</p>
            <p>Revísela manualmente y, si hace falta, pida al proveedor la referencia completa o el DOI antes de validar el resultado.</p>
          </div>
        </div>
      )}
      {match !== "not_found" && (
        <>
          <h3 className="mt-6 text-sm font-semibold text-muted-foreground">Estado de la publicación</h3>
          {pub ? (
            <div className="mt-2">
              <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium", PUBLICATION_CLASS[pub])}>
                {pub === "retracted" ? <XCircle className="h-4 w-4" /> : pub === "current" ? <CheckCircle2 className="h-4 w-4" /> : null}
                {PUBLICATION_LABEL[pub]}{pub === "retracted" && ev.retraction_date ? ` (${ev.retraction_date})` : ""}
              </span>
              {pub === "retracted" && (
                <p className="mt-2 text-sm text-destructive">
                  {ev.retraction_note ? `${ev.retraction_note} ` : ""}Un artículo retractado no puede usarse como evidencia para respaldar la afirmación.
                </p>
              )}
              {pub === "unknown" && <p className="mt-2 text-xs text-muted-foreground">Compruebe en PubMed si el artículo tiene un aviso de retracción.</p>}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No disponible: esta evaluación se analizó antes de añadir esta comprobación.</p>
          )}

          <h3 className="mt-6 text-sm font-semibold text-muted-foreground">Coincidencia con el producto</h3>
          {pm ? (
            <div className={cn("mt-2 flex gap-2 rounded-lg border p-3 text-sm", PRODUCT_MATCH_WARNING.includes(pm) ? "border-caution/40 bg-caution/10" : "border-success/30 bg-success/10")}>
              {PRODUCT_MATCH_WARNING.includes(pm) ? <AlertTriangle className="h-4 w-4 shrink-0 text-caution" /> : <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />}
              <div>
                <p className="font-semibold">{PRODUCT_MATCH_LABEL[pm]}</p>
                {ev.product_match_note && <p className="mt-0.5">{cleanText(ev.product_match_note)}</p>}
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No disponible: esta evaluación se analizó antes de añadir esta comprobación.</p>
          )}

          <h3 className="mt-6 text-sm font-semibold text-muted-foreground">Información del estudio</h3>
          <p className="mt-1 text-xs text-muted-foreground">Datos tal como los describe el estudio. La aplicación no valora si son aplicables a su hospital.</p>
          <dl className="mt-2 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k} className={k === "Título" || k === "Población estudiada" || k === "Contexto del estudio" ? "sm:col-span-2" : ""}><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v ?? "—"}</dd></div>
            ))}
          </dl>
          {link && (
            <a href={link.href} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
              <ExternalLink className="h-4 w-4" />{link.label}
            </a>
          )}
          {ev.study_summary && (<><h3 className="mt-6 text-sm font-semibold text-muted-foreground">Resumen del estudio</h3><p className="mt-2 text-sm leading-relaxed">{cleanText(ev.study_summary)}</p></>)}
          <h3 className="mt-6 flex items-center gap-2 text-sm font-semibold text-muted-foreground"><Quote className="h-4 w-4" />Fragmento literal del estudio</h3>
          {excerpt && !paraphrase ? (
            <blockquote className="mt-2 border-l-4 border-primary bg-brand-soft p-4 text-sm italic">"{excerpt}"</blockquote>
          ) : (
            <div className="mt-2 flex gap-2 rounded-lg border border-caution/40 bg-caution/10 p-4 text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0 text-caution" />
              <p>
                {paraphrase
                  ? "El análisis no ha podido obtener una cita literal del resumen y solo ofrece una paráfrasis. Compruebe el texto en el artículo original antes de validar el resultado."
                  : "No se ha podido obtener una cita literal del resumen. Compruebe el texto en el artículo original antes de validar el resultado."}
              </p>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

const LEVEL_STYLE = {
  Alta: { width: "100%", bar: "bg-success" },
  Media: { width: "66%", bar: "bg-warning" },
  Baja: { width: "33%", bar: "bg-destructive" },
} as const;

function ResultCard({ ev }: { ev: Evaluation }) {
  const conf = confidenceLevel(ev);
  const style = LEVEL_STYLE[conf.level];
  return (
    <Card step="Paso 2" title="Resultado" icon={<Scale className="h-5 w-5" />}>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div>
          <VerdictBadge verdict={ev.verdict} size="lg" />
          <p className="mt-4 text-sm leading-relaxed">{cleanText(ev.rationale)}</p>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Nivel de confianza</span><span className="font-semibold">{conf.level}</span></div>
          <div className="mt-2 h-2.5 rounded-full bg-muted"><div className={cn("h-2.5 rounded-full", style.bar)} style={{ width: style.width }} /></div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{conf.note}</p>
        </div>
      </div>
    </Card>
  );
}

function Validation({ ev }: { ev: Evaluation }) {
  const qc = useQueryClient();
  const save = useServerFn(saveValidation);
  const auto = asVerdict(ev.verdict) ?? "insufficient_evidence";
  const [choice, setChoice] = useState<Verdict>(asVerdict(ev.human_verdict) ?? auto);
  const [comments, setComments] = useState(ev.reviewer_comments ?? "");
  const [reviewer, setReviewer] = useState("");
  // El nombre se recuerda en este navegador para no tener que escribirlo cada vez.
  useEffect(() => {
    try { setReviewer((r) => r || localStorage.getItem("evidencecheck-reviewer") || ""); } catch { /* sin almacenamiento disponible */ }
  }, []);
  const m = useMutation({
    mutationFn: (v: Verdict) => {
      try { localStorage.setItem("evidencecheck-reviewer", reviewer.trim()); } catch { /* sin almacenamiento disponible */ }
      return save({ data: { id: ev.id, human_verdict: v, reviewer_name: reviewer.trim(), reviewer_comments: comments } });
    },
    onSuccess: async () => { toast.success("Validación guardada"); await qc.invalidateQueries({ queryKey: ["evaluations"] }); },
    onError: () => toast.error("No se ha podido guardar la validación."),
  });
  const modified = choice !== auto;

  return (
    <Card step="Paso 3" title="Validación humana" icon={<UserCheck className="h-5 w-5" />}>
      <Disclaimer />
      {ev.validated_at && (
        <p className="mt-4 text-sm text-success">Validada el {new Date(ev.validated_at).toLocaleDateString("es-ES")}{ev.human_verdict && ev.human_verdict !== ev.verdict ? " (resultado modificado por el evaluador)" : ""}.</p>
      )}
      <h3 className="mt-5 text-sm font-semibold">Resultado según el evaluador</h3>
      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label="Resultado según el evaluador">
        {VERDICTS.map((v) => (
          <button key={v} type="button" role="radio" aria-checked={choice === v} onClick={() => setChoice(v)}
            className={cn("flex items-center gap-2 rounded-lg border p-3 text-left text-sm transition-colors", choice === v ? "border-primary bg-brand-soft font-semibold ring-2 ring-primary/30" : "hover:bg-muted")}>
            <span className={cn("h-3 w-3 shrink-0 rounded-full", VERDICT_DOT[v])} />{VERDICT_LABEL[v]}{v === auto && <span className="ml-auto text-xs font-normal text-muted-foreground">automático</span>}
          </button>
        ))}
      </div>
      {choice === "supported" && ev.publication_status === "retracted" && (
        <p className="mt-3 flex items-center gap-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />El artículo está retractado. Si lo marca como respaldado, explique el motivo en los comentarios.
        </p>
      )}
      <div className="mt-5 space-y-2">
        <Label htmlFor="reviewer">Nombre del evaluador</Label>
        <Input id="reviewer" required maxLength={120} value={reviewer} onChange={(e) => setReviewer(e.target.value)} placeholder="p. ej. Dra. Ana López, Comité de Evaluación Tecnológica" />
        <p className="text-xs text-muted-foreground">Queda registrado en el historial de modificaciones de esta evaluación.</p>
      </div>
      <div className="mt-5 space-y-2">
        <Label htmlFor="comments">Comentarios del evaluador</Label>
        <Textarea id="comments" rows={3} value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Observaciones, solicitudes al proveedor, limitaciones detectadas…" />
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {!modified ? (
          <Button onClick={() => m.mutate(auto)} disabled={m.isPending || !reviewer.trim()}><CheckCircle2 className="h-4 w-4" />Confirmar resultado</Button>
        ) : (
          <Button onClick={() => m.mutate(choice)} disabled={m.isPending || !reviewer.trim()}>Guardar resultado modificado</Button>
        )}
      </div>
    </Card>
  );
}

function HistoryCard({ id }: { id: string }) {
  const { data: history } = useSuspenseQuery(historyQuery(id));
  return (
    <Card step="Paso 4" title="Historial de modificaciones" icon={<History className="h-5 w-5" />}>
      {history.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay cambios registrados en esta evaluación.</p>
      ) : (
        <ol className="space-y-4 border-l-2 border-border pl-5">
          {history.map((h) => (
            <li key={h.id} className="relative">
              <span className={cn("absolute -left-[1.6rem] top-1.5 h-3 w-3 rounded-full border-2 border-card", h.action === "modified" ? "bg-warning" : h.action === "confirmed" ? "bg-success" : "bg-primary")} />
              <p className="text-sm font-semibold">{HISTORY_ACTION_LABEL[h.action] ?? "Cambio"}</p>
              <p className="text-xs text-muted-foreground">
                {formatDateTime(h.created_at)} · {h.action === "analyzed" ? "EvidenceCheck AI" : h.reviewer_name ?? "Evaluador sin identificar"}
              </p>
              <p className="mt-1 text-sm">
                {h.previous_verdict ? <>De <strong>{verdictLabel(h.previous_verdict)}</strong> a <strong>{verdictLabel(h.new_verdict)}</strong></> : <>Resultado: <strong>{verdictLabel(h.new_verdict)}</strong></>}
              </p>
              {h.comment && <p className="mt-1 text-sm text-muted-foreground">"{h.comment}"</p>}
            </li>
          ))}
        </ol>
      )}
      <p className="mt-4 text-xs text-muted-foreground">El nombre lo escribe el evaluador al validar; el prototipo aún no tiene inicio de sesión.</p>
    </Card>
  );
}
