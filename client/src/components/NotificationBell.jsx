import { useQuery } from '@tanstack/react-query';
import { NavLink } from 'react-router-dom';
import Icon from './Icon.jsx';
import { getUnreadCount } from '../api/notifications.js';

export default function NotificationBell({ onClick }) {
  const unreadQuery = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: getUnreadCount,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
  const count = unreadQuery.data?.count ?? 0;
  const label = count ? `Notifications, ${count} unread` : 'Notifications';

  return (
    <div className="flex items-center gap-1">
      <NavLink
        to="/notifications"
        onClick={onClick}
        aria-label={unreadQuery.error ? `${label}, unread count unavailable` : label}
        className="icon-button relative"
      >
        <Icon name="bell" />
        {count > 0 && (
          <span aria-hidden="true" className="absolute right-0 top-0 min-w-4 rounded-full bg-indigo-700 px-1 text-center text-[10px] font-semibold leading-4 text-white">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </NavLink>
      {unreadQuery.error && (
        <button type="button" onClick={() => unreadQuery.refetch()} disabled={unreadQuery.isFetching} aria-label="Retry unread notification count" className="rounded text-xs font-medium text-slate-700 underline">
          Retry
        </button>
      )}
    </div>
  );
}
