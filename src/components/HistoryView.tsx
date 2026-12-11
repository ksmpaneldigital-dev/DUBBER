import { useMemo, useState } from "react";
import { Download, FileText, Play, Search } from "lucide-react";
import { formatBytes, formatDuration } from "../i18n/strings";
import { ProcessingStatus, ProjectRecord, StudioSubTab, UiLang } from "../types";
import { fetchJsonWithRetry } from "../utils/safeFetchJson";

interface HistoryViewProps {
  uiLang: UiLang;
  projects: ProjectRecord[];
  onOpenProject: (id: string, subTab: StudioSubTab) => void;
}

export function HistoryView({
  uiLang,
  projects,
  onOpenProject,
}: HistoryViewProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "processing" | "completed" | "failed"
  >("all");
  const [logText, setLogText] = useState<{ title: string; content: string } | null>(
    null
  );

  function matchesStatusFilter(
    status: ProcessingStatus,
    filter: "all" | "processing" | "completed" | "failed"
  ) {
    if (filter === "all") return true;
    if (filter === "completed") return status === "Completed";
    if (filter === "failed") return status === "Failed" || status === "Cancelled";
    return status !== "Completed" && status !== "Failed" && status !== "Cancelled";
  }

  const filterCounts = useMemo(
    () => ({
      all: projects.length,
      processing: projects.filter((p) =>
        matchesStatusFilter(p.status, "processing")
      ).length,
      completed: projects.filter((p) =>
        matchesStatusFilter(p.status, "completed")
      ).length,
      failed: projects.filter((p) => matchesStatusFilter(p.status, "failed"))
        .length,
    }),
    [projects]
  );

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (!matchesStatusFilter(p.status, statusFilter)) return false;
      if (!query.trim()) return true;
      return p.title.toLowerCase().includes(query.toLowerCase());
    });
  }, [projects, statusFilter, query]);

  async function viewLog(proj: ProjectRecord) {
    try {
      const { data } = await fetchJsonWithRetry<{ log?: string; error?: string }>(
        `/api/projects/${proj.id}/log`
      );
      setLogText({
        title: `${proj.title} · Processing_Log.txt`,
        content: data.log || data.error || "No log recorded.",
      });
    } catch (err) {
      setLogText({
        title: `${proj.title} · Processing_Log.txt`,
        content: err instanceof Error ? err.message : "Failed to load log.",
      });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1E3252] bg-[#0D182C] p-5">
        <div>
          <h1 className="text-lg font-bold text-white sm:text-xl">
            {uiLang === "km"
              ? "ប្រវត្តិដំណើរការ និងកំណត់ត្រា"
              : "Processing History & Export Logs"}
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            {uiLang === "km"
              ? "តាមដានកិច្ចការដែលបានដំណើរការ និងទាញយកឯកសារលទ្ធផល។"
              : "Review all project runs, inspect FFmpeg logs, and download exported deliverables."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={uiLang === "km" ? "ស្វែងរក..." : "Search history..."}
              className="rounded-xl border border-[#243B61] bg-[#15243D] py-2 pl-8 pr-3 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Status Filtering Tabs */}
      <div
        role="tablist"
        aria-label={uiLang === "km" ? "ត្រងប្រវត្តិតាមស្ថានភាព" : "Filter history by status"}
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#1E3252] bg-[#0D182C] p-2.5"
      >
        {(
          [
            {
              id: "all" as const,
              label: uiLang === "km" ? "ទាំងអស់" : "All",
              count: filterCounts.all,
              activeClass: "border-cyan-400/50 bg-[#15243D] text-cyan-200",
            },
            {
              id: "processing" as const,
              label: uiLang === "km" ? "កំពុងដំណើរការ" : "Processing",
              count: filterCounts.processing,
              activeClass: "border-cyan-400/50 bg-cyan-500/15 text-cyan-200",
            },
            {
              id: "completed" as const,
              label: uiLang === "km" ? "បានបញ្ចប់" : "Completed",
              count: filterCounts.completed,
              activeClass:
                "border-emerald-400/50 bg-emerald-500/15 text-emerald-200",
            },
            {
              id: "failed" as const,
              label: uiLang === "km" ? "បរាជ័យ" : "Failed",
              count: filterCounts.failed,
              activeClass: "border-rose-400/50 bg-rose-500/15 text-rose-200",
            },
          ]
        ).map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(tab.id)}
              className={`inline-flex min-h-[36px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? tab.activeClass
                  : "border-transparent text-slate-300 hover:bg-[#15243D]/70 hover:text-white"
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono-num text-[11px] opacity-85">
                ({tab.count})
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#1E3252] bg-[#0D182C] p-12 text-center text-xs text-slate-400">
          {uiLang === "km"
            ? "មិនមានប្រវត្តិការងារត្រូវនឹងការស្វែងរកទេ។"
            : "No matching history records found."}
        </div>
      ) : (
        <div className="divide-y divide-[#1E3252] overflow-hidden rounded-2xl border border-[#1E3252] bg-[#0D182C]">
          {filtered.map((proj) => (
            <div
              key={proj.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      proj.status === "Completed"
                        ? "text-emerald-400"
                        : proj.status === "Failed"
                          ? "text-rose-400"
                          : "text-cyan-300"
                    }`}
                  >
                    {proj.status}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono-num text-slate-400">
                    {new Date(proj.updatedAt).toLocaleString()}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono-num text-slate-400">
                    {formatDuration(proj.videoMeta?.durationSec || 0)} ·{" "}
                    {formatBytes(proj.videoMeta?.fileSizeBytes || 0)}
                  </span>
                </div>
                <p className="truncate text-sm font-bold text-white">
                  {proj.title}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {proj.files.khmerVoice && (
                  <>
                    <a
                      href={`/api/projects/${encodeURIComponent(
                        proj.id
                      )}/voice-track/export?format=wav`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#243B61] bg-[#15243D] px-2.5 py-1.5 text-xs font-semibold text-cyan-200 hover:border-cyan-400/50 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>WAV</span>
                    </a>
                    <a
                      href={`/api/projects/${encodeURIComponent(
                        proj.id
                      )}/voice-track/export?format=mp3`}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>MP3</span>
                    </a>
                  </>
                )}
                {proj.files.dubbedVideo && (
                  <a
                    href={`/api/projects/${proj.id}/files/${proj.files.dubbedVideo}?download=1`}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 px-3 py-1.5 text-xs font-semibold text-emerald-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>MP4</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => viewLog(proj)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#243B61] bg-[#15243D] px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/50"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Log</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProject(proj.id, "translate")}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#15243D] border border-cyan-400/40 px-3 py-1.5 text-xs font-semibold text-cyan-200"
                >
                  <Play className="h-3 w-3" />
                  <span>Open</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {logText && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-[#1E3252] bg-[#0D182C] p-5">
            <div className="flex items-center justify-between border-b border-[#1E3252] pb-3">
              <h3 className="text-sm font-bold text-white">{logText.title}</h3>
              <button
                type="button"
                onClick={() => setLogText(null)}
                className="rounded-lg bg-[#15243D] px-3 py-1 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
            <pre className="mt-3 max-h-[60vh] overflow-auto rounded-xl bg-[#070E1B] p-4 font-mono-num text-xs text-cyan-200 whitespace-pre-wrap">
              {logText.content}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
