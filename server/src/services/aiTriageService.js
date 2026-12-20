import { z } from 'zod';
import { env } from '../config/env.js';
import { ALLOWED_CATEGORIES, ALLOWED_PRIORITIES } from '../models/Report.js';

const CATEGORY_TO_DEPT = {
  road_damage: 'dept_pwd',
  garbage: 'dept_municipal',
  water_leakage: 'dept_water',
  streetlight: 'dept_electricity',
};

const KEYWORD_MAP = {
  road_damage: ['pothole', 'road', 'asphalt', 'pavement', 'crack', 'manhole', 'crater', 'highway'],
  garbage: ['garbage', 'trash', 'waste', 'bin', 'dump', 'litter', 'smell', 'sanitation'],
  water_leakage: ['water', 'leak', 'pipe', 'burst', 'flood', 'drain', 'sewage', 'overflow'],
  streetlight: ['light', 'lamp', 'dark', 'pole', 'flicker', 'bulb', 'street', 'outage'],
};

const aiOutputSchema = z.object({
  aiSummary: z.string().min(5).max(500),
  suggestedCategory: z.enum(ALLOWED_CATEGORIES),
  suggestedPriority: z.enum(ALLOWED_PRIORITIES),
  confidence: z.number().min(0).max(1).optional(),
});

export function buildRuleBasedRecommendation(reportInput, existingReports = []) {
  const text = `${reportInput.title || ''} ${reportInput.description || ''}`.toLowerCase();

  let suggestedCategory = reportInput.category || 'road_damage';
  let bestScore = 0;

  for (const [catId, words] of Object.entries(KEYWORD_MAP)) {
    const score = words.reduce((acc, word) => (text.includes(word) ? acc + 1 : acc), 0);
    if (score > bestScore) {
      bestScore = score;
      suggestedCategory = catId;
    }
  }

  if (!ALLOWED_CATEGORIES.includes(suggestedCategory)) {
    suggestedCategory = 'road_damage';
  }

  const hasUrgentKeyword = [
    'accident',
    'danger',
    'flood',
    'burst',
    'blocked',
    'spark',
    'injury',
  ].some((w) => text.includes(w));

  let suggestedPriority = 'Medium';
  if (reportInput.severity === 'high' || hasUrgentKeyword) {
    suggestedPriority = 'High';
  } else if (reportInput.severity === 'low') {
    suggestedPriority = 'Low';
  }

  const suggestedDepartmentId = CATEGORY_TO_DEPT[suggestedCategory] || 'dept_pwd';

  const areaLower = (reportInput.area || '').trim().toLowerCase();
  const potentialDuplicate = existingReports.find(
    (r) =>
      r.status !== 'Rejected' &&
      r.status !== 'Resolved' &&
      r.category === suggestedCategory &&
      (r.area || '').toLowerCase() === areaLower
  );

  return {
    aiSummary: `Reported ${suggestedCategory.replace('_', ' ')} issue in ${
      reportInput.area || 'unspecified area'
    }. Suggested priority: ${suggestedPriority} based on ${
      reportInput.severity || 'medium'
    } severity${hasUrgentKeyword ? ' and hazard keywords' : ''}.`,
    suggestedCategory,
    suggestedPriority,
    suggestedDepartmentId,
    confidence: bestScore > 0 ? Math.min(0.95, 0.72 + bestScore * 0.06) : 0.74,
    mode: 'rule-fallback',
    duplicateWarning: potentialDuplicate
      ? {
          reportId: potentialDuplicate.reportCode,
          title: potentialDuplicate.title,
          area: potentialDuplicate.area,
          note: `Similar ${suggestedCategory.replace('_', ' ')} report already active in ${potentialDuplicate.area}.`,
        }
      : undefined,
    isAiSuggestion: true,
    generatedAt: new Date(),
  };
}

/**
 * Runs optional server-side AI triage with strict validation & guaranteed failure fallback.
 * If external AI times out, returns invalid output, or throws, the report is NEVER lost.
 */
export async function runAiTriageWithFallback(
  reportInput,
  existingReports = [],
  externalFetcher = fetch
) {
  const fallback = buildRuleBasedRecommendation(reportInput, existingReports);

  if (!env.aiApiUrl || !env.aiApiKey) {
    return fallback;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const response = await externalFetcher(env.aiApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.aiApiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: env.aiModel || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'Classify civic issue into road_damage|garbage|water_leakage|streetlight and priority Low|Medium|High. Return JSON {aiSummary, suggestedCategory, suggestedPriority, confidence}.',
          },
          {
            role: 'user',
            content: `Title: ${reportInput.title}\nDescription: ${reportInput.description}\nSeverity: ${reportInput.severity}\nArea: ${reportInput.area}`,
          },
        ],
      }),
    });

    clearTimeout(timer);

    if (!response.ok) {
      return fallback;
    }

    const payload = await response.json();
    const rawContent =
      payload?.choices?.[0]?.message?.content || JSON.stringify(payload);
    const parsed = aiOutputSchema.safeParse(
      typeof rawContent === 'string' ? JSON.parse(rawContent) : rawContent
    );

    if (!parsed.success) {
      return fallback;
    }

    return {
      ...fallback,
      ...parsed.data,
      suggestedDepartmentId:
        CATEGORY_TO_DEPT[parsed.data.suggestedCategory] || fallback.suggestedDepartmentId,
      mode: 'ai',
      isAiSuggestion: true,
      generatedAt: new Date(),
    };
  } catch {
    // AI failure fallback: never lose report, return rule-based draft marked for manual/supervisor review
    return fallback;
  }
}
