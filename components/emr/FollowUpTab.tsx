"use client";

import { useState } from "react";
import type { FollowUpPlan, FollowUpTask } from "@/lib/types";
import { needsPreventiveHistoryMessage } from "@/lib/plan-enrichment";
import type { SampleNote } from "@/lib/types";

// ── Minimal inline SVG icons ────────────────────────────────────────────────

function IconFlask() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 3h6M9 3v7l-5 9h16l-5-9V3" />
      <path d="M7 18h10" />
    </svg>
  );
}

function IconPill() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10.5 20.5 3.5 13.5a5 5 0 0 1 7.07-7.07l7 7a5 5 0 0 1-7.07 7.07Z" />
      <line x1="8.5" y1="8.5" x2="15.5" y2="15.5" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    </svg>
  );
}

function IconAlertCircle({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function IconTriangle({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function IconClock({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function IconChevron() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

// ── Helpers ─────────────────────────────────────────────────────────────────

interface FollowUpTabProps {
  plan: FollowUpPlan | null;
  sample: SampleNote;
  patientName: string;
  onGoToNotes: () => void;
  checkedKeys: Set<string>;
  onToggle: (key: string) => void;
  onCheckAll: () => void;
}

function sourceLabel(source: FollowUpPlan["source"]): string {
  if (source === "gemini") return "Gemini-enhanced";
  if (source === "llm") return "AI-enhanced";
  return "Rule-based";
}

function formatExtractedAt(iso: string): string {
  return new Date(iso).toLocaleString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function taskKey(id: string): string {
  return `task:${id}`;
}

function isDueTiming(label: string): "overdue" | "due" | null {
  const n = label.trim().toLowerCase();
  if (n === "overdue" || n.includes("overdue")) return "overdue";
  if (n === "today" || n === "due") return "due";
  return null;
}

function TimingBadge({ label }: { label: string }) {
  const kind = isDueTiming(label);
  if (kind === "overdue") {
    return (
      <span className="action-timing action-timing-overdue">
        <IconAlertCircle size={12} /> OVERDUE!!
      </span>
    );
  }
  if (kind === "due") {
    return (
      <span className="action-timing action-timing-due">
        <IconAlertCircle size={12} /> DUE NOW!
      </span>
    );
  }
  return (
    <span className="action-timing">
      <IconClock size={12} /> {label}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: FollowUpTask["priority"] }) {
  if (priority === "high") {
    return (
      <span className="priority-badge priority-high">
        <IconAlertCircle size={11} /> Urgent
      </span>
    );
  }
  if (priority === "medium") {
    return (
      <span className="priority-badge priority-medium">
        <IconTriangle size={11} /> Caution
      </span>
    );
  }
  return null;
}

const MAIN_CATEGORIES = [
  { key: "lab" as const, label: "Labs", Icon: IconFlask },
  { key: "medication" as const, label: "Medications", Icon: IconPill },
  { key: "preventive" as const, label: "Preventive Care", Icon: IconShield },
];

const PREVENTIVE_SUBSECTIONS = [
  { key: "screening" as const, label: "Checkups & Screenings" },
  { key: "vaccination" as const, label: "Vaccinations" },
  { key: "counseling" as const, label: "Preventive Counseling" },
];

function TaskRow({
  task,
  checked,
  onToggle,
}: {
  task: FollowUpTask;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <li className={`task-checklist-item ${checked ? "is-done" : ""}`}>
      <label className="emr-checkbox-label">
        <input
          type="checkbox"
          className="emr-checkbox"
          checked={checked}
          onChange={onToggle}
        />
        <span className="emr-checkbox-box" aria-hidden />
        <span className="task-checklist-body">
          <span className="task-checklist-title-row">
            <span className="task-checklist-title">{task.title}</span>
            <PriorityBadge priority={task.priority} />
          </span>
          <span className="task-checklist-desc">{task.description}</span>
          <span className="task-checklist-meta">
            <TimingBadge label={task.dueDateLabel} />
          </span>
        </span>
      </label>
    </li>
  );
}

function SectionHeader({
  label,
  count,
  isOpen,
  onToggle,
  Icon,
}: {
  label: string;
  count: number;
  isOpen: boolean;
  onToggle: () => void;
  Icon: () => JSX.Element;
}) {
  return (
    <div
      className="plan-category-header"
      onClick={onToggle}
      role="button"
      aria-expanded={isOpen}
      tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onToggle()}
    >
      <div className="plan-category-header-left">
        <h4>
          <Icon />
          {label}
        </h4>
        <span className="group-count">{count}</span>
      </div>
      <span className={`plan-category-toggle ${isOpen ? "is-open" : ""}`}>
        <IconChevron />
      </span>
    </div>
  );
}

export function FollowUpTab({
  plan,
  sample,
  patientName,
  onGoToNotes,
  checkedKeys,
  onToggle,
  onCheckAll,
}: FollowUpTabProps) {
  const [openSections, setOpenSections] = useState<Set<string>>(
    new Set(["lab", "medication", "preventive"])
  );

  const toggleSection = (key: string) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (!plan) {
    return (
      <div className="tab-empty">
        <p>No follow-up plan yet.</p>
        <button type="button" className="btn btn-blue" onClick={onGoToNotes}>
          Go to Visit Notes to generate
        </button>
      </div>
    );
  }

  const totalItems = plan.tasks.length;
  const completedCount = plan.tasks.filter((t) => checkedKeys.has(taskKey(t.id))).length;
  const showHistoryWarning = needsPreventiveHistoryMessage(sample);

  return (
    <div className="tab-panel tab-panel-followup">
      <div className="tab-panel-header">
        <div>
          <h3>Follow-Up Plan</h3>
          <p className="tab-panel-sub">
            {sourceLabel(plan.source)} · {formatExtractedAt(plan.extractedAt)}
          </p>
        </div>
        {totalItems > 0 && (
          <button type="button" className="btn btn-outline" onClick={onCheckAll}>
            Check All
          </button>
        )}
      </div>

      <div className="plan-summary-card">
        <strong>Summary for {patientName}</strong>
        <p>{plan.patientFriendlySummary}</p>
      </div>

      {totalItems > 0 && (
        <p className="checklist-progress muted">
          {completedCount} of {totalItems} completed
        </p>
      )}

      {showHistoryWarning && (
        <div className="preventive-history-notice">
          Additional patient history required to determine preventive screening eligibility.
        </div>
      )}

      {MAIN_CATEGORIES.map((cat) => {
        if (cat.key !== "preventive") {
          const tasks = plan.tasks.filter((t) => t.category === cat.key);
          if (!tasks.length) return null;
          const isOpen = openSections.has(cat.key);
          return (
            <section key={cat.key} className={`plan-category plan-category-${cat.key}`}>
              <SectionHeader
                label={cat.label}
                count={tasks.length}
                isOpen={isOpen}
                onToggle={() => toggleSection(cat.key)}
                Icon={cat.Icon}
              />
              <div className={`plan-category-body ${isOpen ? "" : "is-collapsed"}`}>
                <ul className="task-checklist">
                  {tasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      checked={checkedKeys.has(taskKey(task.id))}
                      onToggle={() => onToggle(taskKey(task.id))}
                    />
                  ))}
                </ul>
              </div>
            </section>
          );
        }

        const preventiveTasks = plan.tasks.filter((t) => t.category === "preventive");
        if (!preventiveTasks.length) return null;
        const isOpen = openSections.has("preventive");

        return (
          <section key="preventive" className="plan-category plan-category-preventive">
            <SectionHeader
              label={cat.label}
              count={preventiveTasks.length}
              isOpen={isOpen}
              onToggle={() => toggleSection("preventive")}
              Icon={cat.Icon}
            />
            <div className={`plan-category-body ${isOpen ? "" : "is-collapsed"}`}>
              {PREVENTIVE_SUBSECTIONS.map((sub) => {
                const subTasks = preventiveTasks.filter(
                  (t) => (t.preventiveSubsection ?? "screening") === sub.key
                );
                if (!subTasks.length) return null;
                return (
                  <div key={sub.key} className="preventive-subsection">
                    <h5>{sub.label}</h5>
                    <ul className="task-checklist">
                      {subTasks.map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          checked={checkedKeys.has(taskKey(task.id))}
                          onToggle={() => onToggle(taskKey(task.id))}
                        />
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
