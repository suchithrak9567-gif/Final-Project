import { DEPARTMENTS, ISSUE_CATEGORIES } from '../utils/constants';

const KEYWORD_MAP = {
  road_damage: ['pothole', 'road', 'asphalt', 'pavement', 'crack', 'manhole', 'crater', 'highway'],
  garbage: ['garbage', 'trash', 'waste', 'bin', 'dump', 'litter', 'smell', 'sanitation'],
  water_leakage: ['water', 'leak', 'pipe', 'burst', 'flood', 'drain', 'sewage', 'overflow'],
  streetlight: ['light', 'lamp', 'dark', 'pole', 'flicker', 'bulb', 'street', 'outage'],
};

/**
 * MVP Rule-Based + Text Triage Service.
 * All outputs are strictly marked as AI Suggestions requiring mandatory human review.
 * Also performs simple same-category / same-area duplicate warning (MVP scope).
 */
export function generateAiRecommendations(reportInput, existingReports = []) {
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

  // Validate against allowed categories
  const categoryObj =
    ISSUE_CATEGORIES.find((c) => c.id === suggestedCategory) || ISSUE_CATEGORIES[0];

  // Simple Priority Rules based on severity + hazard keywords
  const hasUrgentKeyword = ['accident', 'danger', 'flood', 'burst', 'blocked', 'spark', 'injury'].some(
    (w) => text.includes(w)
  );
  let suggestedPriority = 'Medium';
  if (reportInput.severity === 'high' || hasUrgentKeyword) {
    suggestedPriority = 'High';
  } else if (reportInput.severity === 'low') {
    suggestedPriority = 'Low';
  }

  // Fixed category-to-department mapping
  const suggestedDept =
    DEPARTMENTS.find((d) => d.id === categoryObj.defaultDepartment) || DEPARTMENTS[0];

  // Simple same-category & same-area duplicate warning
  const areaLower = (reportInput.area || '').trim().toLowerCase();
  const potentialDuplicate = existingReports.find(
    (r) =>
      r.status !== 'Rejected' &&
      r.status !== 'Resolved' &&
      r.category === categoryObj.id &&
      r.area.toLowerCase() === areaLower
  );

  const summary = `Reported ${categoryObj.label.toLowerCase()} issue in ${
    reportInput.area || 'unspecified area'
  }. Suggested priority: ${suggestedPriority} based on ${
    reportInput.severity || 'medium'
  } citizen severity${hasUrgentKeyword ? ' and hazard indicators' : ''}.`;

  return {
    aiSummary: summary,
    suggestedCategory: categoryObj.id,
    suggestedPriority,
    suggestedDepartmentId: suggestedDept.id,
    confidence: bestScore > 0 ? Math.min(0.95, 0.72 + bestScore * 0.06) : 0.74,
    duplicateWarning: potentialDuplicate
      ? {
          reportId: potentialDuplicate.id,
          title: potentialDuplicate.title,
          area: potentialDuplicate.area,
          note: `Similar ${categoryObj.label} report already active in ${potentialDuplicate.area}.`,
        }
      : null,
    isAiSuggestion: true,
    generatedAt: new Date().toISOString(),
  };
}
