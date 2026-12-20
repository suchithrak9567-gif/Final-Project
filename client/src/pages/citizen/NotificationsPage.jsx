import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Bell, CheckCheck, CheckCircle2, Info } from 'lucide-react';
import {
  markAllAsReadThunk,
  markAsReadThunk,
} from '../../store/slices/notificationsSlice';
import { ROLES } from '../../utils/constants';

export function NotificationsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const notifications = useSelector((state) => state.notifications.items);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleOpen = (notif) => {
    dispatch(markAsReadThunk(notif.id));
    if (!notif.reportId) return;
    if (user?.role === ROLES.ADMIN) {
      navigate('/admin/review');
    } else if (user?.role === ROLES.OFFICER) {
      navigate('/officer/dashboard');
    } else {
      navigate(`/track-complaints?id=${notif.reportId}`);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {unreadCount} unread status alerts and review updates
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => dispatch(markAllAsReadThunk())}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-blue-600" />
            Mark all as read
          </button>
        )}
      </div>

      <div className="civic-card divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            No notifications right now.
          </div>
        ) : (
          notifications.map((item) => {
            const Icon =
              item.type === 'success'
                ? CheckCircle2
                : item.type === 'warning'
                ? AlertTriangle
                : Info;
            const iconStyle =
              item.type === 'success'
                ? 'bg-emerald-50 text-emerald-600'
                : item.type === 'warning'
                ? 'bg-amber-50 text-amber-600'
                : 'bg-blue-50 text-blue-600';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpen(item)}
                className={`w-full text-left p-4 sm:p-5 flex items-start gap-4 hover:bg-slate-50 transition-colors cursor-pointer ${
                  !item.read ? 'bg-blue-50/30' : ''
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconStyle}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{item.title}</p>
                    {!item.read && (
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{item.description}</p>
                  <span className="text-[11px] text-slate-400 mt-1.5 block">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
