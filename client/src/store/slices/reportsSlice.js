import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';
import { ROLES } from '../../utils/constants';
import { logout } from './authSlice';

export const fetchReports = createAsyncThunk(
  'reports/fetchReports',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/reports');
      return data.reports || [];
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load reports.');
    }
  }
);

export const fetchActivityLogs = createAsyncThunk(
  'reports/fetchActivityLogs',
  async (role, { rejectWithValue }) => {
    try {
      const endpoint = role === ROLES.ADMIN ? '/admin/audit-logs' : '/reports/activity/me';
      const { data } = await api.get(endpoint);
      return data.auditLogs || [];
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load activity logs.');
    }
  }
);

export const fetchAdminSummary = createAsyncThunk(
  'reports/fetchAdminSummary',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/admin/summary');
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load summary.');
    }
  }
);

export const submitReportThunk = createAsyncThunk(
  'reports/submitReport',
  async (payload, { rejectWithValue }) => {
    try {
      const form = new FormData();
      form.append('title', payload.title);
      form.append('description', payload.description);
      form.append('category', payload.category);
      form.append('severity', payload.severity);
      form.append('area', payload.area);
      form.append('address', payload.address);
      if (payload.coordinates?.lat !== undefined) form.append('lat', String(payload.coordinates.lat));
      if (payload.coordinates?.lng !== undefined) form.append('lng', String(payload.coordinates.lng));
      if (payload.mapPin?.x !== undefined) form.append('pinX', String(payload.mapPin.x));
      if (payload.mapPin?.y !== undefined) form.append('pinY', String(payload.mapPin.y));
      if (payload.imageFile) form.append('image', payload.imageFile);

      const { data } = await api.post('/reports', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.report;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to submit report.');
    }
  }
);

export const editReportThunk = createAsyncThunk(
  'reports/editReport',
  async ({ reportId, updates, editSummary }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/reports/${reportId}`, {
        ...updates,
        editSummary,
      });
      return data.report;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update report.');
    }
  }
);

export const deleteReportThunk = createAsyncThunk(
  'reports/deleteReport',
  async ({ reportId, reason }, { rejectWithValue }) => {
    try {
      await api.delete(`/reports/${reportId}`, { data: { reason } });
      return reportId;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete report.');
    }
  }
);

export const reviewAndAssignThunk = createAsyncThunk(
  'reports/reviewAndAssign',
  async ({ reportId, ...payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/admin/reports/${reportId}/review`, payload);
      return data.report;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Review decision failed.');
    }
  }
);

export const updateStatusByOfficerThunk = createAsyncThunk(
  'reports/updateStatusByOfficer',
  async ({ reportId, nextStatus, note }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/officer/reports/${reportId}/status`, {
        nextStatus,
        note,
      });
      return data.report;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Status update failed.');
    }
  }
);

const initialState = {
  items: [],
  auditLogs: [],
  adminSummary: null,
  loading: false,
  error: null,
};

const reportsSlice = createSlice({
  name: 'reports',
  initialState,
  reducers: {
    clearReportsError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    const upsertReport = (state, action) => {
      const updated = action.payload;
      const idx = state.items.findIndex((r) => r.id === updated.id);
      if (idx >= 0) {
        state.items[idx] = updated;
      } else {
        state.items.unshift(updated);
      }
    };

    builder
      .addCase(logout, () => initialState)
      .addCase(fetchReports.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchReports.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchReports.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchActivityLogs.fulfilled, (state, action) => {
        state.auditLogs = action.payload;
      })
      .addCase(fetchAdminSummary.fulfilled, (state, action) => {
        state.adminSummary = action.payload;
      })
      .addCase(submitReportThunk.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(editReportThunk.fulfilled, upsertReport)
      .addCase(deleteReportThunk.fulfilled, (state, action) => {
        state.items = state.items.filter((r) => r.id !== action.payload);
      })
      .addCase(reviewAndAssignThunk.fulfilled, upsertReport)
      .addCase(updateStatusByOfficerThunk.fulfilled, upsertReport);
  },
});

export const { clearReportsError } = reportsSlice.actions;
export default reportsSlice.reducer;
