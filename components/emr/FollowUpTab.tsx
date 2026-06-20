import type { FollowUpPlan } from "@/lib/types";

interface FollowUpTabProps {
  plan: FollowUpPlan | null;
  patientName: string;
  onGoToNotes: () => void;
  checkedKeys: Set<string>;
  onToggle: (key: string) => void;
  onCheckAll: () => void;
}

function urgencyGroup(priority: string): "urgent" | "routine" | "note" {
  if (priority === "high") return "urgent";
  if (priority === "medium") return "routine";
  return "note";
}

function sourceLabel(source: FollowUpPlan["source"]): string {
  if (source === "gemini") return "Gemini-enhanced";
  if (source === "llm") return "AI-enhanced";
  return "Rule-based";
}

const GROUPS = [
  { key: "urgent" as const, label: "Urgent", icon: "⚠" },
  { key: "routine" as const, label: "Routine", icon: "◆" },
  { key: "note" as const, label: "Note", icon: "○" },
];

function taskKey(id: string): string {
  return `task:${id}`;
}

function checklistKey(item: string): string {
  return `check:${item}`;
}

export function FollowUpTab({
  plan,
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

  const totalItems = plan.tasks.length + plan.checklist.length;
  const completedCount =
    plan.tasks.filter((t) => checkedKeys.has(taskKey(t.id))).length +
    plan.checklist.filter((item) => checkedKeys.has(checklistKey(item))).length;

  return (
    <div className="tab-panel tab-panel-followup">
      <div className="tab-panel-header">
        <div>
          <h3>AI Follow-Up Plan</h3>
          <p className="tab-panel-sub">
            {sourceLabel(plan.source)} · {new Date(plan.extractedAt).toLocaleString()}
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

      {GROUPS.map((group) => {
        const tasks = plan.tasks.filter((t) => urgencyGroup(t.priority) === group.key);
        if (!tasks.length) return null;
        return (
          <section key={group.key} className={`action-group group-${group.key}`}>
            <h4>
              <span className="group-icon">{group.icon}</span> {group.label}
              <span className="group-count">{tasks.length}</span>
            </h4>
            <ul className="task-checklist">
              {tasks.map((task) => {
                const key = taskKey(task.id);
                const checked = checkedKeys.has(key);
                return (
                  <li key={task.id} className={`task-checklist-item ${checked ? "is-done" : ""}`}>
                    <label className="emr-checkbox-label">
                      <input
                        type="checkbox"
                        className="emr-checkbox"
                        checked={checked}
                        onChange={() => onToggle(key)}
                      />
                      <span className="emr-checkbox-box" aria-hidden />
                      <span className="task-checklist-body">
                        <span className="task-checklist-title">{task.title}</span>
                        <span className="task-checklist-desc">{task.description}</span>
                        <span className="task-checklist-meta">
                          <span className="action-category">{task.category}</span>
                          <span className="action-timing">⏰ {task.dueDateLabel}</span>
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {plan.checklist.length > 0 && (
        <section className="checklist-section">
          <h4>Patient checklist</h4>
          <ul className="task-checklist task-checklist-compact">
            {plan.checklist.map((item) => {
              const key = checklistKey(item);
              const checked = checkedKeys.has(key);
              return (
                <li key={item} className={`task-checklist-item ${checked ? "is-done" : ""}`}>
                  <label className="emr-checkbox-label">
                    <input
                      type="checkbox"
                      className="emr-checkbox"
                      checked={checked}
                      onChange={() => onToggle(key)}
                    />
                    <span className="emr-checkbox-box" aria-hidden />
                    <span className="task-checklist-title">{item}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
