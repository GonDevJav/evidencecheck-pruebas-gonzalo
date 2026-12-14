import { Info } from "lucide-react";
export function Disclaimer() {
  return (
    <div className="flex gap-3 rounded-lg border border-primary/30 bg-brand-soft p-4 text-sm text-accent-foreground">
      <Info className="h-5 w-5 shrink-0 text-primary" />
      <p><strong>El resultado es una ayuda para la evaluación. La decisión final corresponde al evaluador humano.</strong></p>
    </div>
  );
}
