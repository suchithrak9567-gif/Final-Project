import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';
import { fetchAdminUsers, fetchCurrentUser } from './store/slices/authSlice';
import { fetchNotifications } from './store/slices/notificationsSlice';
import {
  fetchActivityLogs,
  fetchAdminSummary,
  fetchReports,
} from './store/slices/reportsSlice';
import { ROLES } from './utils/constants';

export function App() {
  const dispatch = useDispatch();
  const { user, token } = useSelector((state) => state.auth);
  const userId = user?.id;
  const userRole = user?.role;

  useEffect(() => {
    if (!token) return;
    dispatch(fetchCurrentUser());
  }, [dispatch, token]);

  useEffect(() => {
    if (!token || !userId) return;
    dispatch(fetchReports());
    dispatch(fetchNotifications());
    dispatch(fetchActivityLogs(userRole));
    if (userRole === ROLES.ADMIN) {
      dispatch(fetchAdminUsers());
      dispatch(fetchAdminSummary());
    }
  }, [dispatch, token, userId, userRole]);

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
