import {
  Bell,
  BellOff,
  Clapperboard,
  FolderKanban,
  History,
  Home,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import { UI_COPY } from "../i18n/strings";
import { NavTab, UiLang } from "../types";
import { BrowserNotificationPermission } from "../utils/notifications";

interface NavShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  uiLang: UiLang;
  onToggleUiLang: () => void;
  onTriggerImport: () => void;
  activeQueueCount: number;
  notificationPermission: BrowserNotificationPermission;
  onNotificationButtonClick: () => void;
}

export function NavShell({
  activeTab,
  onSelectTab,
  uiLang,
  onToggleUiLang,
  onTriggerImport,
  activeQueueCount,
  notificationPermission,
  onNotificationButtonClick,
}: NavShellProps) {
  const copy = UI_COPY[uiLang];

  const items: Array<{
    id: NavTab;
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { id: "home", label: copy.nav.home, icon: Home },
    {
      id: "projects",
      label: copy.nav.projects,
      icon: FolderKanban,
      badge: activeQueueCount > 0 ? activeQueueCount : undefined,
    },
    { id: "studio", label: copy.nav.studio, icon: Sparkles },
    { id: "history", label: copy.nav.history, icon: History },
    { id: "settings", label: copy.nav.settings, icon: Settings },
  ];

  return (
    <>
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1E3252] bg-[#070E1B]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab("home")}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#15243D] border border-[#243B61] text-cyan-400">
              <Clapperboard className="h-4 w-4" />
            </span>
            <span className="text-sm font-bold tracking-tight text-white sm:text-base">
              KIKSMA AI VIDEO STUDIO
            </span>
          </button>

          {/* Right Controls: Notification Bell + Language Switch + Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onNotificationButtonClick}
              title={
                notificationPermission === "granted"
                  ? uiLang === "km"
                    ? "ការជូនដំណឹងត្រូវបានបើក"
                    : "Browser notifications enabled"
                  : uiLang === "km"
                    ? "បើកការជូនដំណឹងពេលរួចរាល់"
                    : "Enable render notifications"
              }
              aria-label={
                notificationPermission === "granted"
                  ? "Browser notifications enabled"
                  : "Enable browser notifications"
              }
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                notificationPermission === "granted"
                  ? "border-cyan-400/40 bg-[#0D182C] text-cyan-300 hover:bg-[#15243D]"
                  : "border-amber-400/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
              }`}
            >
              {notificationPermission === "denied" ||
              notificationPermission === "unsupported" ? (
                <BellOff className="h-3.5 w-3.5" />
              ) : (
                <Bell className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {notificationPermission === "granted"
                  ? uiLang === "km"
                    ? "ជូនដំណឹង: បើក"
                    : "Alerts On"
                  : uiLang === "km"
                    ? "បើកជូនដំណឹង"
                    : "Enable Alerts"}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleUiLang}
              className="min-h-[38px] rounded-xl border border-[#1E3252] bg-[#0D182C] px-3 py-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:border-cyan-400/50 hover:bg-[#15243D] whitespace-nowrap shrink-0"
            >
              {uiLang === "km" ? "KM · ខ្មែរ" : "EN · English"}
            </button>

            <button
              type="button"
              onClick={onTriggerImport}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>{copy.startNew}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex fixed left-0 top-[63px] bottom-0 z-20 w-[220px] flex-col justify-between border-r border-[#1E3252] bg-[#0A1324] px-3 py-5">
        <nav aria-label="Main Navigation" className="space-y-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-[#15243D] text-cyan-300 border border-cyan-400/30"
                    : "text-slate-300 hover:bg-[#0D182C] hover:text-white border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-cyan-400" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="font-mono-num text-xs font-semibold text-cyan-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="rounded-xl border border-[#1E3252] bg-[#0D182C] p-3.5 text-xs text-slate-400">
          <p className="font-semibold text-slate-200">SR DUBBER Engine</p>
          <p className="mt-1 leading-relaxed text-[11px]">
            Gemini AI · FFmpeg · Khmer TTS
          </p>
        </div>
      </aside>

      {/* Mobile Fixed 5-Tab Bottom Navigation */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#1E3252] bg-[#0A1324]/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 transition-colors ${
                  active ? "text-cyan-300" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-[68px] text-[10px] font-medium tracking-tight">
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="absolute right-3 top-1.5 font-mono-num text-[10px] font-bold text-emerald-400">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
