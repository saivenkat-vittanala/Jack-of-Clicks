import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useId, useMemo, useState, type ChangeEvent, type ReactNode } from "react";

import logo from "@/assets/jackofclicks-logo-whitebg.png.asset.json";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  advisorReportSchema,
  MAX_PAGES,
  MAX_QUERIES,
  parsePerformanceTable,
  STREAM_ERROR_MARK,
  topRows,
  type AdvisorReport,
  type Recommendation,
} from "@/lib/seo-advisor";
import { deleteSeoReport, getAdvisorAccess, listSeoReports, saveSeoReport } from "@/lib/seo-advisor.functions";

const CATEGORY_LABEL: Record<Recommendation["category"], string> = {
  title_and_description: "Title & description",
  content: "Page content",
  new_page: "New page",
  internal_links: "Links between pages",
  technical: "Technical",
  other: "Other",
};

export function SeoAdvisorPage({ user }: { user: { id: string; email: string } }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const checkAccess = useServerFn(getAdvisorAccess);
  const access = useQuery({ queryKey: ["advisor-access", user.id], queryFn: () => checkAccess() });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="app-shell min-h-screen bg-brand-soft text-foreground">
      <header className="border-b bg-background">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 sm:px-6">
          <a href="/" aria-label="Jackofclicks home" className="min-w-0">
            <img src={logo.url} alt="Jackofclicks" width={1920} height={428} className="h-auto w-36" />
          </a>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden max-w-56 truncate text-sm text-muted-foreground sm:block">{user.email}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {access.isPending ? (
          <p className="text-sm text-muted-foreground">Checking your access…</p>
        ) : access.isError ? (
          <Notice title="Access could not be checked">Reload the page to try again.</Notice>
        ) : access.data.allowed ? (
          <Advisor />
        ) : (
          <Notice title="This account can't open the SEO advisor">
            You are signed in as {user.email || "an account without an email"}. Sign out and use a site owner's account.
          </Notice>
        )}
      </main>
    </div>
  );
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border bg-background p-6">
      <h1 className="font-display text-xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

type Status = { kind: "idle" } | { kind: "working"; received: number } | { kind: "error"; message: string };

export function Advisor() {
  const queryClient = useQueryClient();
  const [queriesText, setQueriesText] = useState("");
  const [pagesText, setPagesText] = useState("");
  const [period, setPeriod] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [report, setReport] = useState<(AdvisorReport & { saved: boolean }) | null>(null);

  const queries = useMemo(() => parsePerformanceTable(queriesText), [queriesText]);
  const pages = useMemo(() => parsePerformanceTable(pagesText), [pagesText]);
  const hasData = queries.length + pages.length > 0;

  const fetchReports = useServerFn(listSeoReports);
  const reports = useQuery({ queryKey: ["seo-reports"], queryFn: () => fetchReports() });
  const save = useServerFn(saveSeoReport);
  const remove = useServerFn(deleteSeoReport);
  const removeReport = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["seo-reports"] }),
  });

  async function analyse() {
    setStatus({ kind: "working", received: 0 });
    setReport(null);
    const sentQueries = topRows(queries, MAX_QUERIES);
    const sentPages = topRows(pages, MAX_PAGES);
    try {
      const { data } = await supabase.auth.getSession();
      const response = await fetch("/api/seo-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ period, queries: sentQueries, pages: sentPages }),
      });
      if (!response.ok || !response.body) {
        setStatus({ kind: "error", message: (await response.text()) || "The analysis could not be started." });
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setStatus({ kind: "working", received: text.length });
      }
      const failure = text.indexOf(STREAM_ERROR_MARK);
      if (failure !== -1) {
        setStatus({ kind: "error", message: text.slice(failure + 1) });
        return;
      }
      const parsed = advisorReportSchema.safeParse(JSON.parse(text));
      if (!parsed.success) {
        setStatus({ kind: "error", message: "The answer came back incomplete. Your data is still here; try again." });
        return;
      }
      const sorted = { ...parsed.data, recommendations: [...parsed.data.recommendations].sort((a, b) => a.priority - b.priority) };
      const saved = await save({
        data: { ...sorted, period, queryCount: sentQueries.length, pageCount: sentPages.length },
      }).catch(() => ({ ok: false as const }));
      setReport({ ...sorted, saved: saved.ok });
      setStatus({ kind: "idle" });
      if (saved.ok) void queryClient.invalidateQueries({ queryKey: ["seo-reports"] });
    } catch {
      setStatus({ kind: "error", message: "The analysis could not be completed. Your data is still here; try again." });
    }
  }

  return (
    <div className="grid gap-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Owner tool</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">SEO advisor</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Add your Google Search Console numbers and get a short, prioritized list of what to improve on
          jackofclicks.com first.
        </p>
      </div>

      <section aria-labelledby="how" className="rounded-2xl border bg-background p-5 sm:p-6">
        <h2 id="how" className="font-display text-lg font-bold">
          How to get the data
        </h2>
        <ol className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-3 sm:gap-6">
          <li>
            <span className="font-semibold text-foreground">1.</span> In Search Console, open Performance → Search
            results and pick a date range.
          </li>
          <li>
            <span className="font-semibold text-foreground">2.</span> Choose Export → Download CSV. The download
            contains Queries.csv and Pages.csv.
          </li>
          <li>
            <span className="font-semibold text-foreground">3.</span> Add both files below, or paste the rows from the
            Queries and Pages tables.
          </li>
        </ol>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <DataInput
          title="Search queries"
          hint="Queries.csv, or rows copied from the Queries table"
          value={queriesText}
          onChange={setQueriesText}
          rows={queries.length}
          limit={MAX_QUERIES}
          placeholder={"Top queries,Clicks,Impressions,CTR,Position\nwikipedia page creation services,3,390,0.77%,14.2"}
        />
        <DataInput
          title="Pages"
          hint="Pages.csv, or rows copied from the Pages table"
          value={pagesText}
          onChange={setPagesText}
          rows={pages.length}
          limit={MAX_PAGES}
          placeholder={"Top pages,Clicks,Impressions,CTR,Position\nhttps://jackofclicks.com/,2,800,0.25%,48"}
        />
      </div>

      <div className="grid gap-4 rounded-2xl border bg-background p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:p-6">
        <label className="grid gap-1.5 text-sm font-medium">
          Period covered (optional)
          <input
            value={period}
            maxLength={80}
            onChange={(event) => setPeriod(event.target.value)}
            placeholder="Last 28 days"
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <Button
          type="button"
          size="lg"
          disabled={!hasData || status.kind === "working"}
          onClick={() => void analyse()}
          className="h-10"
        >
          {status.kind === "working" ? "Analysing…" : "Get recommendations"}
        </Button>
        <div aria-live="polite" className="text-sm sm:col-span-2">
          {status.kind === "working" && (
            <p className="text-muted-foreground">
              {status.received === 0
                ? "Reading your data. This usually takes under a minute; keep this page open."
                : `Writing recommendations… ${status.received.toLocaleString()} characters so far.`}
            </p>
          )}
          {status.kind === "error" && <p className="text-destructive">{status.message}</p>}
          {status.kind === "idle" && !hasData && (
            <p className="text-muted-foreground">Add search queries, pages, or both to begin.</p>
          )}
        </div>
      </div>

      {report && (
        <section aria-labelledby="result" className="grid gap-4">
          <h2 id="result" className="font-display text-2xl font-bold">
            Your prioritized improvements
          </h2>
          {!report.saved && (
            <p className="text-sm text-destructive">This report could not be saved, so copy anything you want to keep.</p>
          )}
          <ReportView summary={report.summary} recommendations={report.recommendations} />
        </section>
      )}

      <section aria-labelledby="history" className="grid gap-3">
        <h2 id="history" className="font-display text-xl font-bold">
          Earlier reports
        </h2>
        {reports.isPending ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : reports.isError ? (
          <p className="text-sm text-destructive">Saved reports could not be loaded.</p>
        ) : reports.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">Reports you create are saved here.</p>
        ) : (
          <ul className="grid gap-3">
            {reports.data.map((item) => (
              <li key={item.id} className="rounded-2xl border bg-background">
                <details>
                  <summary className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 sm:px-6">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">
                        {new Date(item.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                        {item.period ? ` · ${item.period}` : ""}
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {item.queryCount} queries, {item.pageCount} pages, {item.recommendations.length} recommendations
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-medium text-primary">Open</span>
                  </summary>
                  <div className="grid gap-4 border-t p-4 sm:p-6">
                    <ReportView summary={item.summary} recommendations={item.recommendations} />
                    <div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={removeReport.isPending}
                        onClick={() => removeReport.mutate(item.id)}
                      >
                        Delete this report
                      </Button>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function DataInput(props: {
  title: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
  rows: number;
  limit: number;
  placeholder: string;
}) {
  const id = useId();
  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) props.onChange(await file.text());
    event.target.value = "";
  }
  return (
    <section className="grid gap-3 rounded-2xl border bg-background p-5 sm:p-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold">
            <label htmlFor={id}>{props.title}</label>
          </h2>
          <p className="text-sm text-muted-foreground">{props.hint}</p>
        </div>
        <label className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-accent focus-within:ring-2 focus-within:ring-ring">
          Choose file
          <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" onChange={(event) => void onFile(event)} className="sr-only" />
        </label>
      </div>
      <textarea
        id={id}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        placeholder={props.placeholder}
        rows={7}
        spellCheck={false}
        className="w-full resize-y rounded-md border border-input bg-background p-3 font-mono text-xs leading-relaxed outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {props.value.trim() === ""
          ? "No data yet."
          : props.rows === 0
            ? "No rows could be read. Each row needs a name, clicks, impressions, CTR and position."
            : props.rows > props.limit
              ? `${props.rows.toLocaleString()} rows read; the ${props.limit} with the most impressions will be analysed.`
              : `${props.rows.toLocaleString()} rows read.`}
      </p>
    </section>
  );
}

const LEVEL_STYLE = {
  high: "bg-primary text-primary-foreground",
  medium: "bg-brand-soft text-foreground",
  low: "bg-muted text-muted-foreground",
} as const;

function ReportView({ summary, recommendations }: AdvisorReport) {
  return (
    <div className="grid gap-4">
      <p className="rounded-2xl border bg-background p-5 sm:p-6">{summary}</p>
      <ol className="grid gap-4">
        {recommendations.map((item) => (
          <li
            key={`${item.priority}-${item.title}`}
            className="grid gap-3 rounded-2xl border bg-background p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-5 sm:p-6"
          >
            <span
              aria-label={`Priority ${item.priority}`}
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-bold text-primary-foreground"
            >
              {item.priority}
            </span>
            <div className="grid min-w-0 gap-3">
              <h3 className="font-display text-lg font-bold">{item.title}</h3>
              <div className="flex flex-wrap gap-2 text-xs font-medium">
                <span className="rounded-full border px-2.5 py-1">{CATEGORY_LABEL[item.category]}</span>
                <span className={`rounded-full px-2.5 py-1 ${LEVEL_STYLE[item.impact]}`}>Impact: {item.impact}</span>
                <span className="rounded-full border px-2.5 py-1">Effort: {item.effort}</span>
              </div>
              {item.target && <p className="break-words text-sm text-muted-foreground">For: {item.target}</p>}
              <p>{item.action}</p>
              {item.evidence && (
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">Why: </span>
                  {item.evidence}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
