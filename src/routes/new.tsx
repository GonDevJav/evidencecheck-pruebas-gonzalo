import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, ChevronDown, Loader2 } from "lucide-react";
import { submitEvaluation, runAnalysis, evaluationsQuery } from "@/lib/evaluations.functions";
import { normalizeName, similarName } from "@/lib/verdicts";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/new")({
  head: () => ({
    meta: [
      { title: "Nueva evaluación — EvidenceCheck AI" },
      { name: "description", content: "Envíe la afirmación de un proveedor y su referencia científica para verificarla." },
      { property: "og:title", content: "Nueva evaluación — EvidenceCheck AI" },
      { property: "og:description", content: "Envíe la afirmación de un proveedor y su referencia científica para verificarla." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(evaluationsQuery()).catch(() => null),
  component: NewEvaluation,
});

function NewEvaluation() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const submit = useServerFn(submitEvaluation);
  const analyze = useServerFn(runAnalysis);
  const [form, setForm] = useState({ vendor_name: "", product_name: "", claim: "", reference: "" });
  const { data: existing } = useSuspenseQuery(evaluationsQuery());
  const vendors = useMemo(() => uniqueNames(existing.map((e) => e.vendor_name)), [existing]);
  const products = useMemo(
    () => uniqueNames(existing.filter((e) => normalizeName(e.vendor_name) === normalizeName(form.vendor_name)).map((e) => e.product_name)),
    [existing, form.vendor_name],
  );
  const vendorSuggestion = similarName(form.vendor_name, vendors);
  const productSuggestion = similarName(form.product_name, products);

  const m = useMutation({
    mutationFn: async () => {
      const id = await submit({ data: form });
      const res = await analyze({ data: { id } });
      return { id, res };
    },
    onSuccess: async ({ id, res }) => {
      await qc.invalidateQueries({ queryKey: ["evaluations"] });
      if (!res.ok) toast.error(res.error);
      navigate({ to: "/results/$id", params: { id } });
    },
    onError: () => toast.error("Revise los campos e inténtelo de nuevo."),
  });

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Nueva evaluación</h1>
      <p className="mt-1 text-sm text-muted-foreground">Introduzca la afirmación del proveedor y la referencia científica que cita. Se localizará la referencia y se contrastará con la afirmación.</p>
      <form
        className="mt-6 space-y-5 rounded-xl border bg-card p-6 shadow-xs"
        onSubmit={(e) => { e.preventDefault(); m.mutate(); }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="vendor">Nombre del proveedor</Label>
            <ComboInput id="vendor" value={form.vendor_name} options={vendors} onChange={(v) => setForm((f) => ({ ...f, vendor_name: v }))} placeholder={vendors.length ? "Elija de la lista o escriba uno nuevo" : "p. ej. Aidoc"} emptyText="Todavía no hay proveedores registrados" />
            {vendorSuggestion && (
              <Suggestion text={vendorSuggestion} onUse={() => setForm({ ...form, vendor_name: vendorSuggestion })} kind="proveedor" />
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="product">Nombre de la herramienta de IA</Label>
            <ComboInput id="product" value={form.product_name} options={products} onChange={(v) => setForm((f) => ({ ...f, product_name: v }))} placeholder={products.length ? "Elija de la lista o escriba una nueva" : "p. ej. BriefCase ICH"} emptyText={form.vendor_name ? "Este proveedor todavía no tiene herramientas registradas" : "Elija primero el proveedor"} />
            {productSuggestion && (
              <Suggestion text={productSuggestion} onUse={() => setForm({ ...form, product_name: productSuggestion })} kind="herramienta" />
            )}
          </div>
        </div>
        <div className="space-y-2"><Label htmlFor="claim">Afirmación del proveedor</Label><Textarea id="claim" required minLength={5} rows={3} value={form.claim} onChange={set("claim")} placeholder="p. ej. La herramienta reduce en un 30 % el tiempo necesario para revisar radiografías" /></div>
        <div className="space-y-2"><Label htmlFor="reference">Referencia científica</Label><Textarea id="reference" required minLength={5} rows={3} value={form.reference} onChange={set("reference")} placeholder="Título del estudio, autores, revista y año" /></div>
        <Button type="submit" className="w-full" disabled={m.isPending}>
          {m.isPending ? (<><Loader2 className="h-4 w-4 animate-spin" />Analizando la evidencia… puede tardar un minuto</>) : "Analizar"}
        </Button>
      </form>
    </div>
  );
}

/** Nombres sin repetir (el primero que se registró de cada uno), en orden alfabético. */
function uniqueNames(names: string[]): string[] {
  const seen = new Map<string, string>();
  for (const n of names) {
    const k = normalizeName(n);
    if (k && !seen.has(k)) seen.set(k, n.trim());
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "es"));
}

function Suggestion({ text, onUse, kind }: { text: string; onUse: () => void; kind: "proveedor" | "herramienta" }) {
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-xs text-caution">
      <AlertTriangle className="h-3.5 w-3.5" />
      Ya existe {kind === "proveedor" ? "un proveedor" : "una herramienta"} con un nombre parecido: ¿quiere decir
      <button type="button" onClick={onUse} className="font-semibold underline">{text}</button>?
    </p>
  );
}

/** Campo de texto con lista desplegable: se puede elegir una opción existente o escribir una nueva. */
function ComboInput({ id, value, options, onChange, placeholder, emptyText }: {
  id: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  placeholder: string;
  emptyText: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const q = normalizeName(value);
  const filtered = q ? options.filter((o) => normalizeName(o).includes(q)) : options;
  const shown = filtered.length ? filtered : options;
  const listId = `${id}-options`;

  const choose = (v: string) => {
    onChange(v);
    setOpen(false);
    setActive(-1);
  };

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        id={id}
        required
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        value={value}
        placeholder={placeholder}
        className="pr-9"
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, shown.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === "Enter" && open && active >= 0 && shown[active]) { e.preventDefault(); choose(shown[active]); }
          else if (e.key === "Escape") setOpen(false);
        }}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={open ? "Cerrar la lista" : "Abrir la lista"}
        className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground hover:text-foreground"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => { setOpen((o) => !o); inputRef.current?.focus(); }}
      >
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border bg-popover p-1 text-sm shadow-md">
          {options.length === 0 ? (
            <li className="px-2 py-1.5 text-muted-foreground">{emptyText}</li>
          ) : (
            <>
              {q && filtered.length === 0 && (
                <li className="px-2 py-1.5 text-xs text-muted-foreground">Ninguno coincide: se registrará como nuevo. Registrados:</li>
              )}
              {shown.map((o, i) => (
                <li
                  key={o}
                  role="option"
                  aria-selected={o === value}
                  className={cn("flex cursor-pointer items-center justify-between rounded px-2 py-1.5", i === active ? "bg-accent" : "hover:bg-accent")}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o)}
                >
                  {o}
                  {o === value && <Check className="h-4 w-4 text-primary" />}
                </li>
              ))}
            </>
          )}
        </ul>
      )}
    </div>
  );
}
