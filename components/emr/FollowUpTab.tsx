import type { FollowUpPlan, FollowUpTask } from "@/lib/types";
import { needsPreventiveHistoryMessage } from "@/lib/plan-enrichment";
import type { SampleNote } from "@/lib/types";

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

function priorityLabel(priority: FollowUpTask["priority"]): string {
  if (priority === "high") return "High priority";
  if (priority === "medium") return "Medium priority";
  return "Low priority";
}

function isDueTiming(label: string): boolean {
  const normalized = label.trim().toLowerCase();
  return normalized === "due" || normalized === "overdue" || normalized === "today";
}

function timingClassName(label: string): string {
  return isDueTiming(label) ? "action-timing action-timing-due" : "action-timing";
}

const MAIN_CATEGORIES = [
  { key: "lab" as const, label: "Labs" },
  { key: "medication" as const, label: "Medication" },
  { key: "preventive" as const, label: "Preventive Care" },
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
            <span className={`priority-badge priority-${task.priority}`}>
              {priorityLabel(task.priority)}
            </span>
          </span>
          <span className="task-checklist-desc">{task.description}</span>
          <span className="task-checklist-meta">
            <span className={timingClassName(task.dueDateLabel)}>⏰ {task.dueDateLabel}</span>
          </span>
        </span>
      </label>
    </li>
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
  if (!plan) {
    return (
      <div className="tab-empty">
        <p>No follow-up plan yet.</p>
        <button type="button" className="btn btn-purple" onClick={onGoToNotes}>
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
          return (
            <section key={cat.key} className={`plan-category plan-category-${cat.key}`}>
              <h4>
                {cat.label}
                <span className="group-count">{tasks.length}</span>
              </h4>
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
            </section>
          );
        }

        const preventiveTasks = plan.tasks.filter((t) => t.category === "preventive");
        if (!preventiveTasks.length) return null;

        return (
          <section key="preventive" className="plan-category plan-category-preventive">
            <h4>
              {cat.label}
              <span className="group-count">{preventiveTasks.length}</span>
            </h4>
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
          </section>
        );
      })}
    </div>
  );
}
