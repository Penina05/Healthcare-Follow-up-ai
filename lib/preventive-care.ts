import type { FollowUpTask, PreventiveSubsection, SampleNote } from "./types";

function stablePreventiveId(title: string): string {
  let hash = 0;
  const key = title.trim().toLowerCase();
  for (let i = 0; i < key.length; i++) {
    hash = (hash << 5) - hash + key.charCodeAt(i);
    hash |= 0;
  }
  return `prev-${Math.abs(hash).toString(36)}`;
}

function preventiveTask(
  title: string,
  description: string,
  subsection: PreventiveSubsection,
  dueDateLabel: string,
  priority: FollowUpTask["priority"],
  dueInDays: number | null = null
): FollowUpTask {
  return {
    id: stablePreventiveId(title),
    title,
    description,
    category: "preventive",
    preventiveSubsection: subsection,
    dueInDays,
    dueDateLabel,
    priority,
  };
}

function hasCondition(conditions: string[], patterns: RegExp[]): boolean {
  const joined = conditions.join(" ").toLowerCase();
  return patterns.some((p) => p.test(joined));
}

/** Age/sex/condition-based preventive care (USPSTF / Canadian Task Force aligned). */
export function generatePreventiveCareTasks(
  sample: SampleNote,
  noteText = ""
): FollowUpTask[] {
  const { age, sex } = sample.patient;
  if (!age || !sex) return [];

  const conditions = sample.conditions;
  const note = noteText.toLowerCase();
  const tasks: FollowUpTask[] = [];

  const hasDiabetes = hasCondition(conditions, [/diabetes/i]);
  const hasHypertension = hasCondition(conditions, [/hypertension|blood pressure/i]);
  const hasDepression = hasCondition(conditions, [/depression|mdd|mental health/i]);
  const hasSmokingCue = /smok|tobacco|-cigarette/i.test(note);

  // ── Checkups & Screenings ──
  if (age >= 18) {
    tasks.push(
      preventiveTask(
        "Blood pressure screening",
        "Annual blood pressure measurement for adult preventive care (USPSTF Grade A).",
        "screening",
        "Due",
        hasHypertension ? "high" : "medium",
        90
      )
    );
  }

  if (age >= 18 && age <= 39) {
    tasks.push(
      preventiveTask(
        "Mental health screening",
        "Depression and anxiety screening recommended for adults (USPSTF Grade B).",
        "screening",
        hasDepression ? "Due" : "Recommended Soon",
        hasDepression ? "high" : "medium",
        365
      )
    );
  }

  if (sex === "F" && age >= 21 && age <= 65) {
    tasks.push(
      preventiveTask(
        "Cervical cancer screening",
        age <= 29
          ? "Pap test every 3 years (USPSTF / Canadian Task Force)."
          : "Pap test or HPV-based screening per age-appropriate interval.",
        "screening",
        "Due",
        "medium",
        365
      )
    );
  }

  if (sex === "F" && age >= 40 && age <= 74) {
    tasks.push(
      preventiveTask(
        "Breast cancer screening (mammography)",
        "Biennial mammography for average-risk women 40–74 (USPSTF Grade B).",
        "screening",
        age >= 50 ? "Due" : "Recommended Soon",
        "medium",
        age >= 50 ? 730 : 365
      )
    );
  }

  if (age >= 45 && age <= 75) {
    tasks.push(
      preventiveTask(
        "Colorectal cancer screening",
        "Screening recommended from age 45 (USPSTF / Canadian Task Force). Colonoscopy, FIT, or other approved modality.",
        "screening",
        "Due",
        "high",
        365
      )
    );
  }

  if (hasDiabetes || age >= 35) {
    tasks.push(
      preventiveTask(
        "Diabetes screening",
        hasDiabetes
          ? "Patient has diabetes — continue structured monitoring and complication screening."
          : "Fasting glucose or HbA1c screening for adults 35–70 with overweight/obesity risk factors (USPSTF Grade B).",
        "screening",
        hasDiabetes ? "Due" : "Recommended Soon",
        hasDiabetes ? "high" : "medium",
        hasDiabetes ? 90 : 365
      )
    );
  }

  if (age >= 40) {
    tasks.push(
      preventiveTask(
        "Cardiovascular risk assessment",
        "Assess 10-year ASCVD risk; repeat lipid panel per CDA minimum retesting intervals when on therapy.",
        "screening",
        "Due",
        hasHypertension || hasDiabetes ? "high" : "medium",
        365
      )
    );
  }

  if (sex === "M" && age >= 55 && age <= 69) {
    tasks.push(
      preventiveTask(
        "Prostate cancer screening discussion",
        "Shared decision-making for PSA testing in men 55–69 (USPSTF Grade C).",
        "screening",
        "Recommended Soon",
        "low",
        null
      )
    );
  }

  if (age >= 65) {
    tasks.push(
      preventiveTask(
        "Fall risk assessment",
        "Annual fall risk screening for adults 65+ (USPSTF Grade B).",
        "screening",
        "Due",
        "high",
        365
      ),
      preventiveTask(
        "Osteoporosis screening (DEXA)",
        sex === "F"
          ? "Bone density screening for women 65+ (USPSTF Grade B)."
          : "Consider DEXA for men 70+ with risk factors.",
        "screening",
        "Due",
        "medium",
        365
      ),
      preventiveTask(
        "Cognitive impairment screening",
        "Brief cognitive assessment when clinically indicated in older adults.",
        "screening",
        "Recommended Soon",
        "medium",
        365
      ),
      preventiveTask(
        "Hearing and vision assessment",
        "Periodic sensory screening for older adults.",
        "screening",
        "Recommended Soon",
        "low",
        365
      )
    );
  }

  if (age < 18) {
    tasks.push(
      preventiveTask(
        "Pediatric wellness visit",
        "Age-appropriate well-child visit with growth and developmental monitoring.",
        "screening",
        "Due",
        "high",
        365
      ),
      preventiveTask(
        "Developmental screening",
        "Standardized developmental screening at recommended pediatric intervals.",
        "screening",
        "Due",
        "medium",
        365
      )
    );
  }

  // ── Vaccinations ──
  tasks.push(
    preventiveTask(
      "Influenza vaccine",
      "Annual influenza immunization for all adults (CDC / Canadian Immunization Guide).",
      "vaccination",
      "Due",
      "medium",
      365
    ),
    preventiveTask(
      "Tdap booster",
      "Tdap booster every 10 years for adults (CDC / Canadian Immunization Guide).",
      "vaccination",
      "Recommended Soon",
      "low",
      null
    ),
    preventiveTask(
      "COVID-19 booster",
      "Seasonal COVID-19 booster when eligible per current public health guidance.",
      "vaccination",
      "Recommended Soon",
      "medium",
      180
    )
  );

  if (age >= 50) {
    tasks.push(
      preventiveTask(
        "Shingles vaccine (Shingrix)",
        "Two-dose Shingrix series recommended for adults 50+ (CDC / NACI).",
        "vaccination",
        "Due",
        "medium",
        null
      )
    );
  }

  if (age >= 65 || hasDiabetes) {
    tasks.push(
      preventiveTask(
        "Pneumococcal vaccine",
        "Pneumococcal immunization for adults 65+ or with chronic conditions (CDC / NACI).",
        "vaccination",
        "Due",
        hasDiabetes ? "high" : "medium",
        null
      )
    );
  }

  if (sex === "F" && age >= 18 && age <= 26) {
    tasks.push(
      preventiveTask(
        "HPV vaccine series",
        "Complete HPV vaccination if series not previously finished (CDC / NACI).",
        "vaccination",
        "Recommended Soon",
        "medium",
        null
      )
    );
  }

  // ── Preventive Counseling ──
  if (hasSmokingCue) {
    tasks.push(
      preventiveTask(
        "Smoking cessation counseling",
        "Offer behavioral support and pharmacotherapy for tobacco cessation (USPSTF Grade A).",
        "counseling",
        "Due",
        "high",
        30
      )
    );
  }

  if (hasDiabetes || hasHypertension) {
    tasks.push(
      preventiveTask(
        "Nutrition and exercise counseling",
        "Structured lifestyle counseling for cardiometabolic risk reduction.",
        "counseling",
        "Recommended Soon",
        "medium",
        null
      )
    );
  }

  if (hasDepression) {
    tasks.push(
      preventiveTask(
        "Behavioral health follow-up",
        "Continue psychotherapy and monitor treatment response with validated tools (e.g., PHQ-9).",
        "counseling",
        "Due",
        "high",
        28
      )
    );
  }

  if (/diet|weight|exercise|lifestyle|counsel/i.test(note)) {
    tasks.push(
      preventiveTask(
        "Lifestyle modification counseling",
        "Reinforce diet, physical activity, and self-management goals discussed at visit.",
        "counseling",
        "Recommended Soon",
        "low",
        null
      )
    );
  }

  return tasks;
}

export function preventiveHistoryRequired(sample: SampleNote): boolean {
  return !sample.patient.age || !sample.patient.sex;
}
