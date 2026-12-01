import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  Compass,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  ShieldCheck
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar() {
  const { user, logout, isSecurityOrAdmin } = useAuth();
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [openNotif, setOpenNotif] = useState(false);

  useEffect(() => {
    if (!user) return;
    apiRequest('/notifications')
      .then((d) => setNotifications(d.notifications || []))
      .catch(() => {});
  }, [user, location.pathname]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markRead = async (id) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch {
      // ignore
    }
  };

  const navLinkClass = (path) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-slate-900">
                CampusFind
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Verified Lost &amp; Found
              </span>
            </div>
          </Link>

          {user && (
            <nav className="hidden items-center gap-1 md:flex">
              <Link to="/" className={navLinkClass('/')}>
                Browse Feed
              </Link>
              <Link to="/report" className={navLinkClass('/report')}>
                <PlusCircle className="h-4 w-4" />
                Report Item
              </Link>
              <Link to="/dashboard" className={navLinkClass('/dashboard')}>
                <LayoutDashboard className="h-4 w-4" />
                My Activity
              </Link>
              {isSecurityOrAdmin && (
                <Link to="/security" className={navLinkClass('/security')}>
                  <ShieldCheck className="h-4 w-4" />
                  Security Desk
                </Link>
              )}
            </nav>
          )}
        </div>

        {user ? (
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenNotif((v) => !v)}
                className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                title="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {openNotif && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenNotif(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Close
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">
                      No notifications yet.
                    </p>
                  ) : (
                    <ul className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.map((n) => (
                        <li
                          key={n._id}
                          onClick={() => markRead(n._id)}
                          className={`cursor-pointer rounded-lg p-2.5 text-xs transition ${
                            n.isRead
                              ? 'bg-slate-50 text-slate-600'
                              : 'bg-indigo-50/70 text-slate-900'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="mt-0.5 text-slate-600">{n.message}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-3 pr-2 sm:flex">
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-800">{user.name}</p>
                <p className="text-[11px] text-slate-500">
                  {user.role === 'security_staff' ? 'Security Desk' : user.email}
                </p>
              </div>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                {user.name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        ) : (
          <Link
            to="/auth"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            Campus Sign In
          </Link>
        )}
      </div>

      {user && (
        <div className="flex items-center justify-around border-t border-slate-100 px-2 py-1.5 md:hidden">
          <Link to="/" className={navLinkClass('/')}>Feed</Link>
          <Link to="/report" className={navLinkClass('/report')}>Report</Link>
          <Link to="/dashboard" className={navLinkClass('/dashboard')}>Activity</Link>
          {isSecurityOrAdmin && (
            <Link to="/security" className={navLinkClass('/security')}>Security</Link>
          )}
        </div>
      )}
    </header>
  );
}
