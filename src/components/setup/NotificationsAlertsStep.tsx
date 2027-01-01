// src/components/setup/NotificationsAlertsStep.tsx
// Module 6: Notifications, Communication & Alerts — 4 Delivery Channels (Email, In-App, WhatsApp, Webhook),
// Pre-Deadline Reminder Cadence, Event-Type Routing Matrix, Editable L1→L2→L3 Escalation SLA & Live Preview.

import { useMemo, useState } from "react";
import type {
  EmployeeItem,
  KeyPersonItem,
  NotificationEventRule,
  NotificationRulesData,
} from "@/hooks/useOrganizationSetup";
import {
  BellRing,
  Mail,
  Webhook,
  ShieldAlert,
  MessageCircle,
  Bell,
  Clock,
  Moon,
  Plus,
  Send,
  CheckCircle2,
  ArrowRight,
  SlidersHorizontal,
  Eye,
} from "lucide-react";

interface Props {
  industryMode: "healthcare" | "factory" | "other";
  orgName: string;
  employees: EmployeeItem[];
  keyPersons: KeyPersonItem[];
  data: NotificationRulesData;
  onChange: (next: NotificationRulesData) => void;
}

const REMINDER_PRESETS = [90, 60, 30, 15, 7, 3, 1];

const DEFAULT_EVENTS = (isHc: boolean): NotificationEventRule[] => [
  { eventKey: "deadlines", label: "Upcoming Statutory Deadlines", severity: "High", email: true, inApp: true, whatsapp: true, webhook: false },
  { eventKey: "overdue", label: "Overdue Compliance Escalations", severity: "Critical", email: true, inApp: true, whatsapp: true, webhook: true },
  { eventKey: "licenses", label: isHc ? "License & NOC Renewals (CEA / BMW / AERB / Fire)" : "License & Permit Renewals (Factory / SPCB / Fire)", severity: "Critical", email: true, inApp: true, whatsapp: true, webhook: true },
  { eventKey: "regulatory", label: "Regulatory Amendments & Gazette Updates", severity: "Medium", email: true, inApp: true, whatsapp: false, webhook: false },
  { eventKey: "audit_capa", label: "Audit Findings & CAPA Assignments", severity: "High", email: true, inApp: true, whatsapp: false, webhook: true },
];

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-[#2457D6]" : "bg-slate-200"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? "translate-x-4" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function NotificationsAlertsStep({
  industryMode,
  orgName,
  employees,
  keyPersons,
  data,
  onChange,
}: Props) {
  const isHc = industryMode === "healthcare";
  const [customDay, setCustomDay] = useState("");
  const [previewChannel, setPreviewChannel] = useState<"email" | "whatsapp" | "inApp">("email");
  const [testSentMsg, setTestSentMsg] = useState<string | null>(null);

  const eventRules = useMemo(
    () => (data.eventRules && data.eventRules.length > 0 ? data.eventRules : DEFAULT_EVENTS(isHc)),
    [data.eventRules, isHc]
  );

  const recipientOptions = useMemo(() => {
    const names = new Set<string>();
    for (const kp of keyPersons) if (kp.fullName.trim()) names.add(`${kp.fullName} (${kp.statutoryRole})`);
    for (const emp of employees) if (emp.fullName.trim()) names.add(`${emp.fullName} (${emp.designation})`);
    return Array.from(names);
  }, [keyPersons, employees]);

  const activeChannelsCount = [
    data.emailEnabled,
    data.inAppEnabled,
    Boolean(data.whatsappEnabled),
    data.webhookEnabled,
  ].filter(Boolean).length;

  const toggleDay = (d: number) => {
    const exists = data.reminderDays.includes(d);
    const next = exists
      ? data.reminderDays.filter((x) => x !== d)
      : [...data.reminderDays, d].sort((a, b) => b - a);
    onChange({ ...data, reminderDays: next });
  };

  const handleAddCustomDay = () => {
    const parsed = parseInt(customDay, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 365) return;
    if (!data.reminderDays.includes(parsed)) {
      onChange({
        ...data,
        reminderDays: [...data.reminderDays, parsed].sort((a, b) => b - a),
      });
    }
    setCustomDay("");
  };

  const toggleEventChannel = (
    eventKey: string,
    channel: "email" | "inApp" | "whatsapp" | "webhook"
  ) => {
    const nextRules = eventRules.map((r) =>
      r.eventKey === eventKey ? { ...r, [channel]: !r[channel] } : r
    );
    onChange({ ...data, eventRules: nextRules });
  };

  const handleTestPreview = () => {
    setTestSentMsg(
      `Test ${previewChannel === "email" ? "Email" : previewChannel === "whatsapp" ? "WhatsApp" : "In-App"} alert preview verified for ${orgName}.`
    );
    setTimeout(() => setTestSentMsg(null), 4000);
  };

  const allDisplayDays = useMemo(() => {
    const set = new Set([...REMINDER_PRESETS, ...(data.reminderDays || [])]);
    return Array.from(set).sort((a, b) => b - a);
  }, [data.reminderDays]);

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-[#0C1B3A]">
            6. Notifications, Communication &amp; Alerts
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure multi-channel delivery (Email, In-App, WhatsApp, Webhook), pre-deadline reminders, event routing, and L1→L3 escalation SLAs.
          </p>
        </div>
      </div>

      {/* Live Notification Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Active Channels
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#0C1B3A] tabular-nums">
              {activeChannelsCount}/4
            </span>
            <span className="text-[11px] font-semibold text-slate-500">enabled</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Reminder Triggers
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-black text-[#102D78] tabular-nums">
              {data.reminderDays.length}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">pre-due milestones</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Escalation SLA
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-sm font-black text-rose-700 tabular-nums">
              Due → +{data.escalationAfterDaysL2}d → +{data.escalationAfterDaysL3}d
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Executive Digest
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-base font-black text-emerald-700">
              {data.digestFrequency}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
              @ {data.digestTime || "09:00"}
            </span>
          </div>
        </div>
      </div>

      {/* 1. Alert Delivery Channels (4 Channels) */}
      <div className="bg-slate-50/75 border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102D78]">
            <Mail className="w-4 h-4 text-[#2457D6]" />
            <span>Alert Delivery Channels</span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            Enable at least 1 delivery channel
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {/* Email */}
          <div
            className={`p-4 rounded-xl bg-white border transition-colors space-y-2.5 ${
              data.emailEnabled ? "border-blue-200 shadow-2xs" : "border-slate-200"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center">
                  <Mail className="w-4 h-4 text-rose-600" />
                </div>
                <div>
                  <div className="font-extrabold text-[#0C1B3A]">Email Notifications</div>
                  <div className="text-[10px] text-slate-500">
                    Deadline reminders, digests &amp; overdue alerts
                  </div>
                </div>
              </div>
              <ToggleSwitch
                checked={data.emailEnabled}
                onChange={(v) => onChange({ ...data, emailEnabled: v })}
                label="Toggle Email Notifications"
              />
            </div>
            {data.emailEnabled && (
              <input
                type="text"
                placeholder="CC / Escalation distribution emails (comma-separated)"
                value={data.ccEmails || ""}
                onChange={(e) => onChange({ ...data, ccEmails: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white text-[11px]"
              />
            )}
          </div>

          {/* In-App */}
          <div
            className={`p-4 rounded-xl bg-white border transition-colors space-y-2.5 ${
              data.inAppEnabled ? "border-blue-200 shadow-2xs" : "border-slate-200"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                  <Bell className="w-4 h-4 text-[#2457D6]" />
                </div>
                <div>
                  <div className="font-extrabold text-[#0C1B3A]">In-App GRC Alerts</div>
                  <div className="text-[10px] text-slate-500">
                    Portal banners &amp; Compliance Notices feed
                  </div>
                </div>
              </div>
              <ToggleSwitch
                checked={data.inAppEnabled}
                onChange={(v) => onChange({ ...data, inAppEnabled: v })}
                label="Toggle In-App GRC Alerts"
              />
            </div>
            {data.inAppEnabled && (
              <div className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                Synced directly to GOVENICS Compliance Portal Notices &amp; Dashboard
              </div>
            )}
          </div>

          {/* WhatsApp Business */}
          <div
            className={`p-4 rounded-xl bg-white border transition-colors space-y-2.5 ${
              data.whatsappEnabled ? "border-emerald-200 shadow-2xs" : "border-slate-200"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <div className="font-extrabold text-[#0C1B3A]">WhatsApp Business Alerts</div>
                  <div className="text-[10px] text-slate-500">
                    Rapid renewal pings &amp; critical escalations
                  </div>
                </div>
              </div>
              <ToggleSwitch
                checked={Boolean(data.whatsappEnabled)}
                onChange={(v) => onChange({ ...data, whatsappEnabled: v })}
                label="Toggle WhatsApp Business Alerts"
              />
            </div>
            {data.whatsappEnabled && (
              <input
                type="text"
                placeholder="WhatsApp Business number or group ID (e.g., +91 98XXX XXXXX)"
                value={data.whatsappNumber || ""}
                onChange={(e) => onChange({ ...data, whatsappNumber: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white text-[11px] font-mono"
              />
            )}
          </div>

          {/* Slack / Teams Webhook */}
          <div
            className={`p-4 rounded-xl bg-white border transition-colors space-y-2.5 ${
              data.webhookEnabled ? "border-indigo-200 shadow-2xs" : "border-slate-200"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <Webhook className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <div className="font-extrabold text-[#0C1B3A]">Slack / Teams Webhook</div>
                  <div className="text-[10px] text-slate-500">
                    Real-time JSON webhook for compliance ops rooms
                  </div>
                </div>
              </div>
              <ToggleSwitch
                checked={data.webhookEnabled}
                onChange={(v) => onChange({ ...data, webhookEnabled: v })}
                label="Toggle Slack or Teams Webhook"
              />
            </div>
            {data.webhookEnabled && (
              <input
                type="url"
                placeholder="https://hooks.slack.com/services/... or Teams webhook URL"
                value={data.webhookUrl}
                onChange={(e) => onChange({ ...data, webhookUrl: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white text-[11px] font-mono"
              />
            )}
          </div>
        </div>
      </div>

      {/* 2. Pre-Deadline Reminder Cadence, Digest & Quiet Hours */}
      <div className="bg-slate-50/75 border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102D78]">
          <BellRing className="w-4 h-4 text-[#2457D6]" />
          <span>Pre-Deadline Reminder Cadence, Digest &amp; Quiet Hours</span>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-bold text-slate-600">
            Select how many days before a statutory due date reminders should fire:
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {allDisplayDays.map((d) => {
              const active = data.reminderDays.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all tabular-nums ${
                    active
                      ? "bg-[#102D78] text-white border-[#102D78] shadow-xs"
                      : "bg-white text-slate-600 border-slate-200 hover:border-[#2457D6]"
                  }`}
                >
                  T-{d} {d === 1 ? "Day" : "Days"}
                </button>
              );
            })}

            {/* Add Custom Day */}
            <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-2 py-1">
              <input
                type="number"
                min={1}
                max={365}
                value={customDay}
                onChange={(e) => setCustomDay(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddCustomDay())}
                placeholder="Custom d"
                className="w-16 text-xs font-bold text-[#0C1B3A] focus:outline-none px-1 tabular-nums"
              />
              <button
                type="button"
                onClick={handleAddCustomDay}
                className="p-1 rounded-lg bg-[#EAF1FF] text-[#102D78] hover:bg-[#2457D6] hover:text-white transition-colors"
                title="Add custom reminder day"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-2 border-t border-slate-200/70 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#2457D6]" /> Executive Digest Frequency
            </span>
            <select
              value={data.digestFrequency}
              onChange={(e) => onChange({ ...data, digestFrequency: e.target.value as any })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="Daily">Daily Digest</option>
              <option value="Weekly">Weekly Digest (Recommended)</option>
              <option value="Fortnightly">Fortnightly Digest</option>
              <option value="Monthly">Monthly Board Summary</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700">Digest Dispatch Time (IST)</span>
            <input
              type="time"
              value={data.digestTime || "09:00"}
              onChange={(e) => onChange({ ...data, digestTime: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold tabular-nums"
            />
          </label>

          <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Moon className="w-4 h-4 text-indigo-500 shrink-0" />
              <div>
                <div className="font-extrabold text-[#0C1B3A] text-[11px]">Weekend Quiet Mode</div>
                <div className="text-[10px] text-slate-500">Pause non-critical alerts on Sun</div>
              </div>
            </div>
            <ToggleSwitch
              checked={Boolean(data.pauseWeekendsNonCritical)}
              onChange={(v) => onChange({ ...data, pauseWeekendsNonCritical: v })}
              label="Pause non-critical weekend alerts"
            />
          </div>
        </div>
      </div>

      {/* 3. Event-Type Channel Routing Matrix */}
      <div className="bg-slate-50/75 border border-slate-200/90 rounded-2xl p-5 space-y-3.5">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102D78]">
          <SlidersHorizontal className="w-4 h-4 text-[#2457D6]" />
          <span>Event-Type Alert Routing Matrix</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr>
                <th className="px-4 py-2.5">Compliance Event</th>
                <th className="px-3 py-2.5">Severity</th>
                <th className="px-3 py-2.5 text-center">Email</th>
                <th className="px-3 py-2.5 text-center">In-App</th>
                <th className="px-3 py-2.5 text-center">WhatsApp</th>
                <th className="px-3 py-2.5 text-center">Webhook</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {eventRules.map((rule) => (
                <tr key={rule.eventKey}>
                  <td className="px-4 py-2.5 font-bold text-[#0C1B3A]">{rule.label}</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                        rule.severity === "Critical"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : rule.severity === "High"
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : "bg-blue-50 text-[#102D78] border-blue-200"
                      }`}
                    >
                      {rule.severity}
                    </span>
                  </td>
                  {(["email", "inApp", "whatsapp", "webhook"] as const).map((ch) => (
                    <td key={ch} className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={rule[ch]}
                        onChange={() => toggleEventChannel(rule.eventKey, ch)}
                        className="w-4 h-4 accent-[#2457D6] cursor-pointer"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Overdue Escalation Hierarchy (Editable L1 → L2 → L3 SLA) */}
      <div className="bg-slate-50/75 border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102D78]">
            <ShieldAlert className="w-4 h-4 text-[#2457D6]" />
            <span>Overdue Escalation Hierarchy (L1 → L2 → L3)</span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            Customize overdue day thresholds &amp; assignees
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
          {/* Level 1 */}
          <div className="p-4 rounded-xl bg-white border border-blue-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#2457D6]">
                Level 1 · On Due Date
              </span>
              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#102D78] font-bold text-[10px]">
                Day 0
              </span>
            </div>
            <label className="block space-y-1">
              <span className="text-[10px] font-bold text-slate-500">Escalation Role</span>
              <input
                type="text"
                value={data.escalationL1Role}
                onChange={(e) => onChange({ ...data, escalationL1Role: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-[#0C1B3A]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] font-bold text-slate-500">Named Recipient (Optional)</span>
              <select
                value={data.escalationL1Recipient || ""}
                onChange={(e) => onChange({ ...data, escalationL1Recipient: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/50 text-[11px] font-semibold"
              >
                <option value="">Auto-route to Task Owner</option>
                {recipientOptions.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Level 2 */}
          <div className="p-4 rounded-xl bg-white border border-amber-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase text-amber-800">
                Level 2 · Escalation
              </span>
              <label className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-1.5 py-0.5">
                <span>+</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={data.escalationAfterDaysL2}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      escalationAfterDaysL2: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-8 bg-transparent text-center font-black focus:outline-none tabular-nums"
                />
                <span>d</span>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[10px] font-bold text-slate-500">Escalation Role</span>
              <input
                type="text"
                value={data.escalationL2Role}
                onChange={(e) => onChange({ ...data, escalationL2Role: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-[#0C1B3A]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] font-bold text-slate-500">Named Recipient (Optional)</span>
              <select
                value={data.escalationL2Recipient || ""}
                onChange={(e) => onChange({ ...data, escalationL2Recipient: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/50 text-[11px] font-semibold"
              >
                <option value="">Auto-route to Dept Head</option>
                {recipientOptions.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Level 3 */}
          <div className="p-4 rounded-xl bg-white border border-rose-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase text-rose-700">
                Level 3 · Executive
              </span>
              <label className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-1.5 py-0.5">
                <span>+</span>
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={data.escalationAfterDaysL3}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      escalationAfterDaysL3: Math.max(
                        data.escalationAfterDaysL2 + 1,
                        Number(e.target.value) || 7
                      ),
                    })
                  }
                  className="w-8 bg-transparent text-center font-black focus:outline-none tabular-nums"
                />
                <span>d</span>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[10px] font-bold text-slate-500">Escalation Role</span>
              <input
                type="text"
                value={data.escalationL3Role}
                onChange={(e) => onChange({ ...data, escalationL3Role: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-[#0C1B3A]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] font-bold text-slate-500">Named Recipient (Optional)</span>
              <select
                value={data.escalationL3Recipient || ""}
                onChange={(e) => onChange({ ...data, escalationL3Recipient: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/50 text-[11px] font-semibold"
              >
                <option value="">Auto-route to Executive Lead</option>
                {recipientOptions.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Visual Escalation Path Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-bold text-slate-600">
          <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#102D78] border border-blue-200">
            L1: {data.escalationL1Role || "Owner"} (Due)
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
            L2: {data.escalationL2Role || "Dept Head"} (+{data.escalationAfterDaysL2}d)
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
            L3: {data.escalationL3Role || "Executive"} (+{data.escalationAfterDaysL3}d)
          </span>
        </div>
      </div>

      {/* 5. Live Notification Preview */}
      <div className="rounded-2xl bg-gradient-to-r from-[#F8FAFF] to-[#EEF4FF] border border-blue-200/80 p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#102D78]">
            <Eye className="w-4 h-4 text-[#2457D6]" />
            <span>Live Alert Preview</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            {(
              [
                { id: "email", label: "Email" },
                { id: "whatsapp", label: "WhatsApp" },
                { id: "inApp", label: "In-App Banner" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPreviewChannel(tab.id)}
                className={`px-2.5 py-1 rounded-lg border transition-colors ${
                  previewChannel === tab.id
                    ? "bg-[#102D78] text-white border-[#102D78]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-[#2457D6]"
                }`}
              >
                {tab.label}
              </button>
            ))}

            <button
              type="button"
              onClick={handleTestPreview}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#2457D6] hover:bg-[#102D78] text-white transition-colors ml-1"
            >
              <Send className="w-3 h-3" />
              <span>Test Format</span>
            </button>
          </div>
        </div>

        {testSentMsg && (
          <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{testSentMsg}</span>
          </div>
        )}

        <div className="p-4 rounded-xl bg-white border border-slate-200/90 text-xs space-y-1.5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-[#0C1B3A]">
              {previewChannel === "email"
                ? `[GOVENICS Action Required] ${isHc ? "BMW Authorization & Form-IV Renewal" : "SPCB Consent to Operate (CTO) Renewal"} — T-${data.reminderDays[0] || 30}d`
                : previewChannel === "whatsapp"
                  ? `GOVENICS Compliance Alert (${orgName})`
                  : `Upcoming Statutory Deadline · ${orgName}`}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
              T-{data.reminderDays[0] || 30} Days
            </span>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            {isHc
              ? `Reminder for ${orgName}: Bio-Medical Waste (BMW) Authorization & annual Form-IV filing is due in ${data.reminderDays[0] || 30} days. Assigned to ${data.escalationL1Role}. If unresolved after +${data.escalationAfterDaysL2}d overdue, this escalates to ${data.escalationL2Role} and then ${data.escalationL3Role} (+${data.escalationAfterDaysL3}d).`
              : `Reminder for ${orgName}: SPCB Consent to Operate (CTO) & Statutory Compliance filing is due in ${data.reminderDays[0] || 30} days. Assigned to ${data.escalationL1Role}. If unresolved after +${data.escalationAfterDaysL2}d overdue, this escalates to ${data.escalationL2Role} and then ${data.escalationL3Role} (+${data.escalationAfterDaysL3}d).`}
          </p>
        </div>
      </div>
    </div>
  );
}
