import { Link } from "@tanstack/react-router";
export function EvaluationNotFound() {
  return <div className="py-16 text-center"><p className="text-muted-foreground">This evaluation doesn't exist.</p><Link to="/" className="mt-4 inline-block text-primary underline">Back to dashboard</Link></div>;
}
