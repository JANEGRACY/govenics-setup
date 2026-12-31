// src/components/setup/DataSourcesStatCards.tsx
// Executive 6-card live telemetry strip (DB, CMS, Videos, Docs, Emails, Whatsapps)
// backed by real Supabase & WordPress CMS data from /api/setup/data-sources.
// Shows "Nil" whenever a channel has zero live records (never displays fake data).

import { useMemo, useState } from "react";
import {
  DATA_SOURCE_CATEGORIES,
  type DataSourceCategoryKey,
  type DataSourceItem,
  type DataSourceStatus,
  type SetupDataSourcesMap,
} from "@/data/setupDataSources";
import type { SetupStepKey } from "@/hooks/useOrganizationSetup";
import {
  Database,
  Layers,
  FileText,
  Mail,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Plus,
  Search,
  X,
  CheckCircle2,
  AlertTriangle,
  PauseCircle,
  ArrowUpRight,
  Activity,
  Sparkles,
  Inbox,
  ExternalLink,
} from "lucide-react";

interface Props {
  dataSources: SetupDataSourcesMap;
  loading?: boolean;
  syncedAt?: string | null;
  onRefreshLive: () => Promise<void> | void;
  onUpdateDataSources: (next: SetupDataSourcesMap, toastMsg?: string) => void;
  onJumpToStep?: (stepKey: SetupStepKey) => void;
}

const CATEGORY_ICONS: Record<DataSourceCategoryKey, any> = {
  db: Database,
  cms: Layers,
  docs: FileText,
  emails: Mail,
  whatsapps: MessageCircle,
};

const MODULE_TO_STEP_KEY: Record<string, SetupStepKey> = {
  "Organization Configuration": "organization",
  "Master Data Collection": "master-data",
  "Business Process Setup": "processes",
  "Roles & Responsibilities": "roles",
  "Key Persons & Ownership": "key-persons",
  "Notifications & Alerts": "notifications",
  "Setup Readiness Review": "readiness",
  "Compliance Discovery": "discovery",
};

const MODULE_OPTIONS = Object.keys(MODULE_TO_STEP_KEY);

function formatCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
  return num.toLocaleString("en-IN");
}

function StatusBadge({ status }: { status: DataSourceStatus }) {
  if (status === "Connected") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Connected
      </span>
    );
  }
  if (status === "Syncing") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#102D78] border border-blue-200">
        <RefreshCw className="w-2.5 h-2.5 animate-spin text-[#2457D6]" />
        Syncing
      </span>
    );
  }
  if (status === "Needs Attention") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
        <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />
        Attention
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
      <PauseCircle className="w-2.5 h-2.5 text-slate-500" />
      Paused
    </span>
  );
}

export function DataSourcesStatCards({
  dataSources,
  loading = false,
  syncedAt,
  onRefreshLive,
  onUpdateDataSources,
  onJumpToStep,
}: Props) {
  const [selectedKey, setSelectedKey] = useState<DataSourceCategoryKey | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | DataSourceStatus>("All");
  const [syncing, setSyncing] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Inline Add Source form state
  const [newName, setNewName] = useState("");
  const [newSubType, setNewSubType] = useState("");
  const [newLinkedModule, setNewLinkedModule] = useState(MODULE_OPTIONS[0]);
  const [newOwner, setNewOwner] = useState("");
  const [newEndpoint, setNewEndpoint] = useState("");
  const [newCount, setNewCount] = useState("0");

  const overallSummary = useMemo(() => {
    let totalSources = 0;
    let connectedSources = 0;
    let totalItems = 0;
    for (const cat of DATA_SOURCE_CATEGORIES) {
      const items = dataSources[cat.key] || [];
      totalSources += items.length;
      for (const item of items) {
        totalItems += item.recordsCount || 0;
        if (item.status === "Connected" || item.status === "Syncing") connectedSources += 1;
      }
    }
    return { totalSources, connectedSources, totalItems };
  }, [dataSources]);

  const activeCategoryMeta = useMemo(
    () => DATA_SOURCE_CATEGORIES.find((c) => c.key === selectedKey) || null,
    [selectedKey]
  );

  const activeItems = useMemo(() => {
    if (!selectedKey) return [];
    const list = dataSources[selectedKey] || [];
    return list.filter((item) => {
      if (statusFilter !== "All" && item.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${item.name} ${item.subType} ${item.linkedModule || ""} ${item.linkLabel || ""} ${item.owner} ${item.endpointOrPath}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [dataSources, selectedKey, statusFilter, searchQuery]);

  const handleSelectCard = (key: DataSourceCategoryKey) => {
    if (key === "db") return;
    if (selectedKey === key) {
      setSelectedKey(null);
      setShowAddForm(false);
    } else {
      setSelectedKey(key);
      setSearchQuery("");
      setStatusFilter("All");
      setShowAddForm(false);
      const meta = DATA_SOURCE_CATEGORIES.find((c) => c.key === key);
      if (meta) setNewSubType(meta.defaultSubTypes[0]);
    }
  };

  const handleLiveSync = async () => {
    setSyncing(true);
    try {
      await onRefreshLive();
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleItemStatus = (key: DataSourceCategoryKey, id: string) => {
    const items = (dataSources[key] || []).map((item) => {
      if (item.id !== id) return item;
      const nextStatus: DataSourceStatus =
        item.status === "Paused" ? "Connected" : "Paused";
      return {
        ...item,
        status: nextStatus,
        lastSynced: nextStatus === "Connected" ? "Live now" : item.lastSynced,
      };
    });
    onUpdateDataSources({ ...dataSources, [key]: items });
  };

  const handleAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedKey || !newName.trim() || !activeCategoryMeta) return;

    const parsedCount = Math.max(0, Number(newCount) || 0);
    const trimmedEndpoint = newEndpoint.trim();
    const isHttpUrl = /^https?:\/\//i.test(trimmedEndpoint);
    const created: DataSourceItem = {
      id: `${selectedKey}-${Date.now()}`,
      name: newName.trim(),
      subType: newSubType || activeCategoryMeta.defaultSubTypes[0],
      linkedModule: newLinkedModule,
      externalUrl: isHttpUrl ? trimmedEndpoint : undefined,
      linkLabel:
        selectedKey === "cms"
          ? "Open in CMS"
          : selectedKey === "docs"
            ? "Open Document"
            : "Open Link",
      recordsCount: parsedCount,
      volumeLabel: `${parsedCount.toLocaleString("en-IN")} ${activeCategoryMeta.unitLabel.toLowerCase()}`,
      owner: newOwner.trim() || "Compliance Admin",
      status: "Connected",
      lastSynced: "Just added",
      endpointOrPath: trimmedEndpoint || `/${selectedKey}/${newName.trim().toLowerCase().replace(/\s+/g, "-")}`,
    };

    const nextMap: SetupDataSourcesMap = {
      ...dataSources,
      [selectedKey]: [created, ...(dataSources[selectedKey] || [])],
    };
    onUpdateDataSources(
      nextMap,
      `Connected "${created.name}" under ${activeCategoryMeta.label}.`
    );
    setNewName("");
    setNewOwner("");
    setNewEndpoint("");
    setNewCount("0");
    setShowAddForm(false);
  };

  const syncedTimeText = useMemo(() => {
    if (!syncedAt) return null;
    try {
      return new Date(syncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return null;
    }
  }, [syncedAt]);

  return (
    <section className="space-y-3.5" aria-label="Connected Data and Communication Sources">
      {/* Strip Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#EAF1FF] border border-blue-200 flex items-center justify-center">
            <Activity className="w-3.5 h-3.5 text-[#2457D6]" />
          </div>
          <div>
            <h2 className="text-sm font-black text-[#0C1B3A] tracking-tight flex flex-wrap items-center gap-2">
              <span>Enterprise Data &amp; Communication Sources</span>
              {loading ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#102D78] border border-blue-200">
                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                  Syncing live...
                </span>
              ) : overallSummary.totalSources > 0 ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
                  {overallSummary.connectedSources}/{overallSummary.totalSources} Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                  Nil Connected
                </span>
              )}
            </h2>
            <p className="text-[11px] text-slate-500">
              Live telemetry synced from Supabase DB, WordPress CMS, and connected channels. Click any card to drill down.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#0C1B3A] tabular-nums shadow-2xs">
            {loading
              ? "Loading..."
              : overallSummary.totalItems > 0
                ? `${formatCompact(overallSummary.totalItems)} Live Records`
                : "Nil Records"}
          </span>
          <button
            type="button"
            disabled={syncing || loading}
            onClick={handleLiveSync}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#2457D6] text-slate-700 hover:text-[#102D78] transition-colors disabled:opacity-50 shadow-2xs"
            title={syncedTimeText ? `Last synced at ${syncedTimeText}` : "Sync live data"}
          >
            <RefreshCw className={`w-3 h-3 text-[#2457D6] ${syncing || loading ? "animate-spin" : ""}`} />
            <span>{syncing ? "Syncing..." : syncedTimeText ? `Synced ${syncedTimeText}` : "Sync Live"}</span>
          </button>
        </div>
      </div>

      {/* 5 Stat Cards Grid: DB, CMS, Docs, Emails, Whatsapps */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {DATA_SOURCE_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.key];
          const items = dataSources[cat.key] || [];
          const totalRecords = items.reduce((sum, i) => sum + (i.recordsCount || 0), 0);
          const isNil = !loading && (items.length === 0 || totalRecords === 0);
          const isDrillable = cat.key !== "db";
          const isSelected = isDrillable && selectedKey === cat.key;

          const cardClasses = `group relative overflow-hidden text-left rounded-2xl bg-white p-4 border transition-all duration-200 ${
            isSelected
              ? `border-transparent ring-2 ${cat.ringColor} shadow-md -translate-y-0.5`
              : isDrillable
                ? "border-slate-200/90 hover:border-[#2457D6]/45 hover:shadow-md hover:-translate-y-0.5 cursor-pointer"
                : "border-slate-200/90 cursor-default"
          }`;

          const cardBody = (
            <>
              {/* Top Gradient Accent Bar */}
              <div
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${cat.accentFrom} ${cat.accentTo} ${
                  isSelected ? "opacity-100" : isNil ? "opacity-35 group-hover:opacity-80" : "opacity-70 group-hover:opacity-100"
                } transition-opacity`}
              />

              {/* Icon + Live / Nil Status Pill */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div
                  className={`w-9 h-9 rounded-xl ${cat.iconBg} flex items-center justify-center shrink-0 ${
                    isDrillable ? "transition-transform group-hover:scale-105" : ""
                  }`}
                >
                  <Icon className={`w-4 h-4 ${cat.iconColor}`} />
                </div>

                {loading ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-400 border border-slate-200">
                    ...
                  </span>
                ) : isNil ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                    Nil
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Live
                  </span>
                )}
              </div>

              {/* Primary KPI Number (or Nil) */}
              <div className="mt-3">
                <div className="flex items-baseline gap-1.5">
                  {loading ? (
                    <span className="inline-block h-6 w-14 rounded-md bg-slate-100 animate-pulse" />
                  ) : isNil || totalRecords === 0 ? (
                    <span className="text-2xl font-black text-slate-400 tracking-tight leading-none">
                      Nil
                    </span>
                  ) : (
                    <>
                      <span className="text-2xl font-black text-[#0C1B3A] tracking-tight tabular-nums leading-none">
                        {formatCompact(totalRecords)}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {cat.unitLabel}
                      </span>
                    </>
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-[#0C1B3A] truncate">
                    {cat.label}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 truncate">
                    {loading
                      ? "syncing"
                      : isNil
                        ? "Nil"
                        : `${items.length} ${cat.groupNoun}`}
                  </span>
                </div>
              </div>

              {/* Footer */}
              <div
                className={`mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold transition-colors ${
                  !isDrillable
                    ? "text-slate-400"
                    : isSelected
                      ? "text-[#2457D6]"
                      : "text-slate-500 group-hover:text-[#2457D6]"
                }`}
              >
                {isDrillable ? (
                  <>
                    <span className="truncate">{isSelected ? "Viewing details" : "Drill down"}</span>
                    {isSelected ? (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </>
                ) : (
                  <span className="truncate">Supabase Connected</span>
                )}
              </div>
            </>
          );

          if (!isDrillable) {
            return (
              <div key={cat.key} className={cardClasses}>
                {cardBody}
              </div>
            );
          }

          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => handleSelectCard(cat.key)}
              aria-expanded={isSelected}
              className={cardClasses}
            >
              {cardBody}
            </button>
          );
        })}
      </div>

      {/* Expandable Drill-Down Panel */}
      {selectedKey && activeCategoryMeta && (
        <div className="rounded-2xl bg-white border border-blue-200/90 shadow-md overflow-hidden animate-fade-in">
          {/* Drill-Down Top Bar */}
          <div className="px-5 py-4 bg-gradient-to-r from-[#F8FAFF] via-white to-[#F4F8FF] border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              {(() => {
                const ActiveIcon = CATEGORY_ICONS[selectedKey];
                return (
                  <div
                    className={`w-10 h-10 rounded-xl ${activeCategoryMeta.iconBg} border border-slate-200/60 flex items-center justify-center shrink-0 mt-0.5`}
                  >
                    <ActiveIcon className={`w-5 h-5 ${activeCategoryMeta.iconColor}`} />
                  </div>
                );
              })()}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-black text-[#0C1B3A]">
                    {activeCategoryMeta.label} — {activeCategoryMeta.shortTitle}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider border ${activeCategoryMeta.badgeBg} ${activeCategoryMeta.badgeText}`}
                  >
                    Live Drill-Down
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeCategoryMeta.tagline}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={syncing || loading}
                onClick={handleLiveSync}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:border-[#2457D6] hover:text-[#102D78] text-xs font-bold text-slate-700 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#2457D6] ${syncing || loading ? "animate-spin" : ""}`}
                />
                <span>{syncing || loading ? "Syncing..." : "Sync Now"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold hover:opacity-95 transition-opacity shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add {activeCategoryMeta.label} Source</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedKey(null);
                  setShowAddForm(false);
                }}
                aria-label="Close drill-down"
                className="p-1.5 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-[#0C1B3A] hover:bg-slate-50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Channel Switcher Tabs + Sub-KPI Strip */}
          <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-200/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {DATA_SOURCE_CATEGORIES.filter((cat) => cat.key !== "db").map((cat) => {
                const total = (dataSources[cat.key] || []).reduce(
                  (sum, i) => sum + (i.recordsCount || 0),
                  0
                );
                const active = cat.key === selectedKey;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => handleSelectCard(cat.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all tabular-nums ${
                      active
                        ? "bg-[#102D78] text-white shadow-2xs"
                        : "bg-white text-slate-600 border border-slate-200 hover:border-[#2457D6] hover:text-[#102D78]"
                    }`}
                  >
                    {cat.label} ({total === 0 ? "Nil" : formatCompact(total)})
                  </button>
                );
              })}
            </div>

            {(() => {
              const allCatItems = dataSources[selectedKey] || [];
              const live = allCatItems.filter((i) => i.status === "Connected" || i.status === "Syncing").length;
              const totalVol = allCatItems.reduce((s, i) => s + (i.recordsCount || 0), 0);
              return (
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
                    <Sparkles className="w-3 h-3 text-[#2457D6]" />
                    {totalVol > 0 ? `${totalVol.toLocaleString("en-IN")} ${activeCategoryMeta.unitLabel}` : "Nil"}
                  </span>
                  {live > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">
                      <CheckCircle2 className="w-3 h-3" />
                      {live} Active
                    </span>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Inline Add New Source Form */}
          {showAddForm && (
            <form
              onSubmit={handleAddSource}
              className="px-5 py-4 bg-blue-50/50 border-b border-blue-200/70 space-y-3"
            >
              <div className="text-xs font-extrabold text-[#102D78]">
                Connect New {activeCategoryMeta.label} Source
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={`e.g., ${activeCategoryMeta.label} Source Name *`}
                  className="lg:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                />
                <select
                  value={newSubType}
                  onChange={(e) => setNewSubType(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {activeCategoryMeta.defaultSubTypes.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <select
                  value={newLinkedModule}
                  onChange={(e) => setNewLinkedModule(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {MODULE_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newOwner}
                  onChange={(e) => setNewOwner(e.target.value)}
                  placeholder="Owner / Team"
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
                <input
                  type="number"
                  min={0}
                  value={newCount}
                  onChange={(e) => setNewCount(e.target.value)}
                  placeholder={`Count (${activeCategoryMeta.unitLabel})`}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold tabular-nums"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <input
                  type="text"
                  value={newEndpoint}
                  onChange={(e) => setNewEndpoint(e.target.value)}
                  placeholder="Endpoint, path, mailbox, or channel identifier (optional)"
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-xl bg-[#102D78] hover:bg-[#0C1B3A] text-white text-xs font-extrabold transition-colors"
                  >
                    Save Source
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Search & Status Filter Bar (only when items exist) */}
          {(dataSources[selectedKey] || []).length > 0 && (
            <div className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Filter ${activeCategoryMeta.label} sources by name, owner, or path...`}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                {(["All", "Connected", "Needs Attention", "Paused"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg border transition-colors ${
                      statusFilter === st
                        ? "bg-[#EAF1FF] text-[#102D78] border-blue-300"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Drill-Down Data Table or Nil Empty State */}
          {(dataSources[selectedKey] || []).length === 0 ? (
            <div className="px-6 py-10 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto">
                <Inbox className="w-5 h-5 text-slate-400" />
              </div>
              <div className="text-sm font-extrabold text-[#0C1B3A]">
                Nil — No live {activeCategoryMeta.label} data found
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No records are currently synced for {activeCategoryMeta.shortTitle}. Click{" "}
                <span className="font-bold text-slate-700">Sync Now</span> to re-check live Supabase/CMS tables or connect a new source.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr>
                    <th className="px-5 py-2.5">Source &amp; Endpoint</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Direct Link</th>
                    <th className="px-3 py-2.5 text-right">{activeCategoryMeta.unitLabel}</th>
                    <th className="px-3 py-2.5">Volume / Metric</th>
                    <th className="px-3 py-2.5">Owner</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Last Synced</th>
                    <th className="px-5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeItems.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-5 py-8 text-center text-slate-500 font-semibold">
                        No {activeCategoryMeta.label} sources match your filter.
                      </td>
                    </tr>
                  ) : (
                    activeItems.map((item) => {
                      const directHref =
                        item.externalUrl ||
                        (/^https?:\/\//i.test(item.endpointOrPath) ? item.endpointOrPath : "");
                      const targetStep = item.linkedModule ? MODULE_TO_STEP_KEY[item.linkedModule] : undefined;
                      const label =
                        item.linkLabel ||
                        (selectedKey === "cms"
                          ? "Open in CMS"
                          : selectedKey === "docs"
                            ? "Open Document"
                            : "Open Link");

                      return (
                        <tr key={item.id} className="hover:bg-blue-50/40">
                          <td className="px-5 py-3">
                            <div className="font-bold text-[#0C1B3A]">{item.name}</div>
                            {directHref ? (
                              <a
                                href={directHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] font-mono text-slate-400 hover:text-[#2457D6] hover:underline truncate block max-w-[280px]"
                              >
                                {item.endpointOrPath}
                              </a>
                            ) : (
                              <div className="text-[10px] font-mono text-slate-400 truncate max-w-[280px]">
                                {item.endpointOrPath}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[11px] whitespace-nowrap">
                              {item.subType}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            {directHref ? (
                              <a
                                href={directHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap bg-[#EAF1FF] text-[#102D78] border border-blue-200 hover:bg-blue-100"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>{label}</span>
                              </a>
                            ) : targetStep && onJumpToStep ? (
                              <button
                                type="button"
                                onClick={() => onJumpToStep(targetStep)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2457D6] hover:text-[#0C2D9C] hover:underline whitespace-nowrap"
                              >
                                <span>{item.linkedModule}</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            ) : (
                              <span className="text-slate-400 font-medium">—</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-extrabold text-[#0C1B3A] tabular-nums">
                            {item.recordsCount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-3 py-3 text-slate-600 font-medium whitespace-nowrap">
                            {item.volumeLabel}
                          </td>
                          <td className="px-3 py-3 text-slate-700 font-semibold whitespace-nowrap">
                            {item.owner}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-3 py-3 text-slate-500 text-[11px] whitespace-nowrap">
                            {item.lastSynced}
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleItemStatus(selectedKey, item.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                item.status === "Paused"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-[#0C1B3A]"
                              }`}
                            >
                              {item.status === "Paused" ? "Resume" : "Pause"}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
