import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { submitEvaluation, runAnalysis } from "@/lib/evaluations.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/new")({
  head: () => ({
    meta: [
      { title: "New evaluation — EvidenceCheck AI" },
      { name: "description", content: "Submit a vendor claim and its cited scientific reference for verification." },
      { property: "og:title", content: "New evaluation — EvidenceCheck AI" },
      { property: "og:description", content: "Submit a vendor claim and its cited scientific reference for verification." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewEvaluation,
});

function NewEvaluation() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const submit = useServerFn(submitEvaluation);
  const analyze = useServerFn(runAnalysis);
  const [form, setForm] = useState({ vendor_name: "", product_name: "", claim: "", reference: "" });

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
    onError: () => toast.error("Please check the fields and try again."),
  });

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">New evaluation</h1>
      <p className="mt-1 text-sm text-muted-foreground">Enter the vendor's claim and the scientific reference they cite. The reference will be located and checked against the claim.</p>
      <form
        className="mt-6 space-y-5 rounded-xl border bg-card p-6 shadow-xs"
        onSubmit={(e) => { e.preventDefault(); m.mutate(); }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="vendor">Vendor name</Label><Input id="vendor" required value={form.vendor_name} onChange={set("vendor_name")} placeholder="e.g. Aidoc" /></div>
          <div className="space-y-2"><Label htmlFor="product">Product name</Label><Input id="product" required value={form.product_name} onChange={set("product_name")} placeholder="e.g. BriefCase ICH" /></div>
        </div>
        <div className="space-y-2"><Label htmlFor="claim">Vendor claim</Label><Textarea id="claim" required minLength={5} rows={3} value={form.claim} onChange={set("claim")} placeholder="e.g. Detects intracranial hemorrhage with 95% sensitivity" /></div>
        <div className="space-y-2"><Label htmlFor="reference">Scientific reference</Label><Textarea id="reference" required minLength={5} rows={3} value={form.reference} onChange={set("reference")} placeholder="Authors. Title. Journal. Year;Volume:Pages. DOI" /></div>
        <Button type="submit" className="w-full" disabled={m.isPending}>
          {m.isPending ? (<><Loader2 className="h-4 w-4 animate-spin" />Analyzing evidence… this can take a minute</>) : "Run evidence analysis"}
        </Button>
      </form>
    </div>
  );
}
