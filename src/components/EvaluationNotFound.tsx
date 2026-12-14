import { Link } from "@tanstack/react-router";
export function EvaluationNotFound() {
  return <div className="py-16 text-center"><p className="text-muted-foreground">Esta evaluación no existe.</p><Link to="/" className="mt-4 inline-block text-primary underline">Volver al panel</Link></div>;
}
