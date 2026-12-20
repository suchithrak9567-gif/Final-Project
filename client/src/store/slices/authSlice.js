import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';

const STORAGE_USER_KEY = 'civicsense_user';
const STORAGE_TOKEN_KEY = 'civicsense_token';

function loadSavedSession() {
  try {
    const tabUser = sessionStorage.getItem(STORAGE_USER_KEY);
    const tabToken = sessionStorage.getItem(STORAGE_TOKEN_KEY);
    if (tabUser && tabToken) {
      return { user: JSON.parse(tabUser), token: tabToken };
    }
  } catch {
    // ignore storage errors
  }
  return { user: null, token: null };
}

function saveTabSession(user, token) {
  sessionStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
  sessionStorage.setItem(STORAGE_TOKEN_KEY, token);
}

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      saveTabSession(data.user, data.token);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Unable to sign in.');
    }
  }
);

export const registerCitizenUser = createAsyncThunk(
  'auth/registerCitizenUser',
  async ({ name, email, password, area }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/register', { name, email, password, area });
      saveTabSession(data.user, data.token);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Registration failed.');
    }
  }
);

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/auth/me');
      sessionStorage.setItem(STORAGE_USER_KEY, JSON.stringify(data.user));
      return data.user;
    } catch (err) {
      sessionStorage.removeItem(STORAGE_USER_KEY);
      sessionStorage.removeItem(STORAGE_TOKEN_KEY);
      return rejectWithValue(err.response?.data?.message || 'Session expired.');
    }
  }
);

export const updateUserProfile = createAsyncThunk(
  'auth/updateUserProfile',
  async ({ name, area }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch('/auth/me', { name, area });
      sessionStorage.setItem(STORAGE_USER_KEY, JSON.stringify(data.user));
      return data.user;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update profile.');
    }
  }
);

export const fetchAdminUsers = createAsyncThunk(
  'auth/fetchAdminUsers',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/admin/users');
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load users.');
    }
  }
);

export const createOfficerAccount = createAsyncThunk(
  'auth/createOfficerAccount',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/admin/officers', payload);
      return data.user;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create officer.');
    }
  }
);

const saved = loadSavedSession();

const initialState = {
  user: saved.user,
  token: saved.token,
  users: [],
  departments: [],
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.users = [];
      state.departments = [];
      state.error = null;
      sessionStorage.removeItem(STORAGE_USER_KEY);
      sessionStorage.removeItem(STORAGE_TOKEN_KEY);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerCitizenUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerCitizenUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(registerCitizenUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.user = null;
        state.token = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(fetchAdminUsers.fulfilled, (state, action) => {
        state.users = action.payload.users || [];
        state.departments = action.payload.departments || [];
      })
      .addCase(createOfficerAccount.fulfilled, (state, action) => {
        state.users.unshift(action.payload);
      });
  },
});

export const { clearAuthError, logout } = authSlice.actions;
export default authSlice.reducer;
