import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { advisorReportSchema, saveReportSchema } from "./seo-advisor";

/** Whether the signed-in account is one of the site owners allowed to use the advisor. */
export const getAdvisorAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("claim_owner_role");
    if (error) {
      console.error("Advisor access check failed:", error.message);
      throw new Error("Access could not be checked. Reload the page to try again.");
    }
    return { allowed: data === true };
  });

export const listSeoReports = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("seo_reports")
      .select("id, created_at, period_label, summary, recommendations, query_count, page_count")
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) {
      console.error("Reports could not be loaded:", error.message);
      throw new Error("Saved reports could not be loaded.");
    }
    return data.map((row) => {
      const report = advisorReportSchema.safeParse({ summary: row.summary, recommendations: row.recommendations });
      return {
        id: row.id,
        createdAt: row.created_at,
        period: row.period_label,
        queryCount: row.query_count,
        pageCount: row.page_count,
        summary: row.summary,
        recommendations: report.success ? report.data.recommendations : [],
      };
    });
  });

export const saveSeoReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => saveReportSchema.parse(input))
  .handler(async ({ data, context }) => {
    // The table's rules let only owners save, so a non-owner's attempt fails here.
    const { error } = await context.supabase.from("seo_reports").insert({
      created_by: context.userId,
      period_label: data.period,
      summary: data.summary,
      recommendations: data.recommendations,
      query_count: data.queryCount,
      page_count: data.pageCount,
    });
    if (error) {
      console.error("Report could not be saved:", error.message);
      return { ok: false as const };
    }
    return { ok: true as const };
  });

export const deleteSeoReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("seo_reports").delete().eq("id", data.id);
    if (error) {
      console.error("Report could not be deleted:", error.message);
      return { ok: false as const };
    }
    return { ok: true as const };
  });
