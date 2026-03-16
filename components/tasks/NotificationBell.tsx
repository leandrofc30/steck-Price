import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../services/supabase';
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
} from '../../services/taskService';

interface Notification {
  id: string;
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
  task?: { title: string };
  task_id?: string;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 1) return 'agora';
  if (m < 60) return `${m}min atrás`;
  if (h < 24) return `${h}h atrás`;
  return `${d}d atrás`;
}

function NotifIcon({ type }: { type: string }) {
  const config: Record<string, { icon: string; bg: string; text: string }> = {
    mention: { icon: 'alternate_email', bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-600 dark:text-blue-400' },
    assignment: { icon: 'person_add', bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-600 dark:text-purple-400' },
    status_change: { icon: 'swap_horiz', bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-600 dark:text-green-400' },
    comment: { icon: 'chat', bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-600 dark:text-orange-400' },
    deadline: { icon: 'schedule', bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-600 dark:text-red-400' },
  };
  const c = config[type] ?? { icon: 'notifications', bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-600 dark:text-gray-400' };
  return (
    <div className={`size-8 rounded-full ${c.bg} flex items-center justify-center flex-shrink-0`}>
      <span className={`material-symbols-outlined text-[16px] ${c.text}`}>{c.icon}</span>
    </div>
  );
}

interface NotificationBellProps {
  onNavigateToTask?: (taskId: string) => void;
}

const NotificationBell: React.FC<NotificationBellProps> = ({ onNavigateToTask }) => {
  const [count, setCount] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  const loadCount = async () => {
    const c = await getUnreadNotificationCount();
    setCount(c);
  };

  const loadNotifications = async () => {
    setLoading(true);
    const data = await getNotifications(30);
    setNotifications(data as Notification[]);
    setLoading(false);
  };

  useEffect(() => {
    loadCount();

    // Escuta novas notificações em tempo real
    supabase.auth.getUser().then(({ data }) => {
      const userId = data.user?.id;
      if (!userId) return;

      const channel = supabase
        .channel(`notif-bell-${userId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'task_notifications',
            filter: `user_id=eq.${userId}`,
          },
          () => {
            setCount(prev => prev + 1);
            if (open) loadNotifications();
          }
        )
        .subscribe();

      return () => { supabase.removeChannel(channel); };
    });
  }, []);

  useEffect(() => {
    if (open) {
      loadNotifications();
    }
  }, [open]);

  // Fecha ao clicar fora
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead();
    setCount(0);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const handleItemClick = async (notif: Notification) => {
    // Marca como lida
    await supabase.from('task_notifications').update({ is_read: true }).eq('id', notif.id);
    setCount(prev => Math.max(0, prev - (notif.is_read ? 0 : 1)));
    setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));

    if (notif.task_id && onNavigateToTask) {
      onNavigateToTask(notif.task_id);
      setOpen(false);
    }
  };

  return (
    <div className="relative" ref={dropRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative size-10 flex items-center justify-center rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors"
      >
        <span className="material-symbols-outlined text-[22px]">notifications</span>
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-black rounded-full border-2 border-white dark:border-gray-900 flex items-center justify-center px-1 animate-in zoom-in duration-200">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-2xl z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50/50 dark:bg-gray-800/50">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Notificações</h3>
              {count > 0 && (
                <span className="bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                  {count}
                </span>
              )}
            </div>
            {count > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs font-bold text-primary hover:underline transition-colors"
              >
                Marcar todas como lidas
              </button>
            )}
          </div>

          {/* Lista */}
          <div className="max-h-[400px] overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-8">
                <span className="material-symbols-outlined animate-spin text-gray-400">progress_activity</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-center px-4">
                <span className="material-symbols-outlined text-4xl text-gray-300 dark:text-gray-600">notifications_none</span>
                <p className="text-sm text-gray-400 font-medium">Nenhuma notificação</p>
                <p className="text-xs text-gray-300 dark:text-gray-600">Você está em dia! 🎉</p>
              </div>
            ) : (
              notifications.map(notif => (
                <button
                  key={notif.id}
                  onClick={() => handleItemClick(notif)}
                  className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left border-b border-gray-50 dark:border-gray-800 last:border-0 ${!notif.is_read ? 'bg-primary/5 dark:bg-primary/10' : ''}`}
                >
                  <NotifIcon type={notif.type} />
                  <div className="flex-1 min-w-0">
                    {notif.task?.title && (
                      <p className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-0.5 truncate">
                        {notif.task.title}
                      </p>
                    )}
                    <p className="text-sm text-gray-700 dark:text-gray-200 leading-snug">
                      {notif.message}
                    </p>
                    <span className="text-[10px] text-gray-400 font-medium mt-1 block">
                      {timeAgo(notif.created_at)}
                    </span>
                  </div>
                  {!notif.is_read && (
                    <span className="size-2 bg-primary rounded-full flex-shrink-0 mt-1.5" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
