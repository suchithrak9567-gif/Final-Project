import mongoose from 'mongoose';

export const ALLOWED_CATEGORIES = ['road_damage', 'garbage', 'water_leakage', 'streetlight'];
export const ALLOWED_SEVERITIES = ['low', 'medium', 'high'];
export const ALLOWED_PRIORITIES = ['Low', 'Medium', 'High'];

export const REPORT_STATUSES = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
};

export const ALLOWED_STATUS_TRANSITIONS = {
  [REPORT_STATUSES.SUBMITTED]: [REPORT_STATUSES.UNDER_REVIEW, REPORT_STATUSES.REJECTED],
  [REPORT_STATUSES.UNDER_REVIEW]: [REPORT_STATUSES.ASSIGNED, REPORT_STATUSES.REJECTED],
  [REPORT_STATUSES.ASSIGNED]: [REPORT_STATUSES.IN_PROGRESS, REPORT_STATUSES.RESOLVED],
  [REPORT_STATUSES.IN_PROGRESS]: [REPORT_STATUSES.RESOLVED],
  [REPORT_STATUSES.RESOLVED]: [],
  [REPORT_STATUSES.REJECTED]: [],
};

const statusHistorySchema = new mongoose.Schema(
  {
    previousStatus: { type: String, default: null },
    newStatus: { type: String, required: true },
    title: { type: String, required: true },
    note: { type: String, default: '' },
    updatedBy: { type: String, required: true },
    role: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    reportCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reporterName: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 15,
      maxlength: 1000,
    },
    category: {
      type: String,
      enum: ALLOWED_CATEGORIES,
      required: true,
      index: true,
    },
    severity: {
      type: String,
      enum: ALLOWED_SEVERITIES,
      required: true,
    },
    area: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    coordinates: {
      lat: { type: Number, default: 12.9716 },
      lng: { type: Number, default: 77.5946 },
    },
    mapPin: {
      x: { type: Number, default: 48 },
      y: { type: Number, default: 46 },
    },
    media: {
      filename: { type: String, default: null },
      originalName: { type: String, default: null },
      mimeType: { type: String, default: null },
      size: { type: Number, default: null },
    },
    status: {
      type: String,
      enum: Object.values(REPORT_STATUSES),
      default: REPORT_STATUSES.UNDER_REVIEW,
      index: true,
    },
    priority: {
      type: String,
      enum: ALLOWED_PRIORITIES,
      default: 'Medium',
      index: true,
    },
    aiRecommendation: {
      aiSummary: { type: String, default: '' },
      suggestedCategory: { type: String, enum: ALLOWED_CATEGORIES },
      suggestedPriority: { type: String, enum: ALLOWED_PRIORITIES },
      suggestedDepartmentId: { type: String },
      confidence: { type: Number, default: 0.75 },
      mode: { type: String, enum: ['ai', 'rule-fallback', 'manual-pending'], default: 'rule-fallback' },
      duplicateWarning: {
        reportId: { type: String },
        title: { type: String },
        area: { type: String },
        note: { type: String },
      },
      isAiSuggestion: { type: Boolean, default: true },
      generatedAt: { type: Date, default: Date.now },
    },
    reviewDecision: {
      decision: { type: String, enum: ['Approved', 'Edited & Approved', 'Rejected'] },
      reviewedBy: { type: String },
      reviewedAt: { type: Date },
      note: { type: String },
      editedFields: { type: [String], default: [] },
    },
    assignedDepartmentId: {
      type: String,
      default: null,
      index: true,
    },
    assignedOfficerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    assignedOfficerName: {
      type: String,
      default: null,
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    lastAction: {
      type: String,
      default: 'Submitted',
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

reportSchema.index({ createdAt: -1 });
reportSchema.index({ status: 1, priority: 1 });

export const Report = mongoose.model('Report', reportSchema);
