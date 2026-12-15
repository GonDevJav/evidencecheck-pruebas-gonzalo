import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { listEvaluations, getEvaluation, createEvaluation, analyzeEvaluation, listVendorEvaluations, validateEvaluation, listHistory, listVendorHistory } from "./evaluations.server";
import { VERDICTS } from "./verdicts";

export const fetchVendorEvaluations = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ vendor: z.string().min(1).max(200) }).parse(d))
  .handler(({ data }) => listVendorEvaluations(data.vendor));

export const saveValidation = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        human_verdict: z.enum(VERDICTS),
        reviewer_name: z.string().trim().min(1).max(120),
        reviewer_comments: z.string().max(3000),
      })
      .parse(d),
  )
  .handler(({ data }) => validateEvaluation(data));

export const fetchHistory = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(({ data }) => listHistory(data.id));

export const fetchVendorHistory = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ vendor: z.string().min(1).max(200) }).parse(d))
  .handler(({ data }) => listVendorHistory(data.vendor));

export const fetchEvaluations = createServerFn({ method: "GET" }).handler(() => listEvaluations());

export const fetchEvaluation = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(({ data }) => getEvaluation(data.id));

export const submitEvaluation = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        vendor_name: z.string().trim().min(1).max(200),
        product_name: z.string().trim().min(1).max(200),
        claim: z.string().trim().min(5).max(3000),
        reference: z.string().trim().min(5).max(2000),
      })
      .parse(d),
  )
  .handler(({ data }) => createEvaluation(data));

export const runAnalysis = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    try {
      await analyzeEvaluation(data.id);
      return { ok: true as const };
    } catch (e) {
      console.error("analysis failed", e);
      return { ok: false as const, error: "No se ha podido completar el análisis. Inténtelo de nuevo." };
    }
  });

export const evaluationsQuery = () =>
  queryOptions({ queryKey: ["evaluations"], queryFn: () => fetchEvaluations() });
export const evaluationQuery = (id: string) =>
  queryOptions({ queryKey: ["evaluations", id], queryFn: () => fetchEvaluation({ data: { id } }) });
export const vendorEvaluationsQuery = (vendor: string) =>
  queryOptions({ queryKey: ["evaluations", "vendor", vendor], queryFn: () => fetchVendorEvaluations({ data: { vendor } }) });
export const historyQuery = (id: string) =>
  queryOptions({ queryKey: ["evaluations", id, "history"], queryFn: () => fetchHistory({ data: { id } }) });
export const vendorHistoryQuery = (vendor: string) =>
  queryOptions({ queryKey: ["evaluations", "vendor", vendor, "history"], queryFn: () => fetchVendorHistory({ data: { vendor } }) });
