import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { showNotificationNow } from "../../libs/localNotifications";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from "../../libs/notifications";

const NotificationsContext = createContext(null);

export function NotificationsProvider({ userId, children }) {
  const [data, setData] = useState({
    userId: null,
    notifications: [],
    loading: true,
  });

  // Only expose notifications belonging to the currently signed-in user.
  const isCurrentUser = data.userId === userId;

  const notifications = userId && isCurrentUser ? data.notifications : [];

  const loading = userId ? !isCurrentUser || data.loading : false;

  const refresh = useCallback(async () => {
    if (!userId) return;

    setData((current) => ({
      userId,
      notifications: current.userId === userId ? current.notifications : [],
      loading: true,
    }));

    try {
      const list = await fetchNotifications(userId);

      setData((current) => {
        if (current.userId !== userId) return current;

        return {
          ...current,
          notifications: list,
          loading: false,
        };
      });
    } catch (error) {
      console.error("Error refreshing notifications:", error);

      setData((current) => {
        if (current.userId !== userId) return current;

        return {
          ...current,
          loading: false,
        };
      });
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    let mounted = true;

    fetchNotifications(userId)
      .then((list) => {
        if (!mounted) return;

        setData({
          userId,
          notifications: list,
          loading: false,
        });
      })
      .catch((error) => {
        if (!mounted) return;

        console.error("Error loading notifications:", error);

        setData((current) => {
          if (current.userId !== userId) return current;

          return {
            ...current,
            loading: false,
          };
        });
      });

    const unsubscribe = subscribeToNotifications(userId, (n) => {
      if (!mounted) return;

      setData((current) => {
        const existing = current.userId === userId ? current.notifications : [];

        if (existing.some((x) => x.id === n.id)) {
          return current;
        }

        return {
          userId,
          notifications: [n, ...existing],
          loading: current.userId === userId ? current.loading : true,
        };
      });

      if (
        !n.type?.startsWith("appointment_reminder") &&
        n.type !== "session_live"
      ) {
        showNotificationNow({
          title: n.title,
          body: n.body,
          data: { type: n.type },
        });
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [userId]);

  const markRead = useCallback(
    async (id) => {
      setData((current) => {
        if (current.userId !== userId) return current;

        return {
          ...current,
          notifications: current.notifications.map((n) =>
            n.id === id ? { ...n, is_read: true } : n,
          ),
        };
      });

      await markNotificationRead(id);
    },
    [userId],
  );

  const markAllRead = useCallback(async () => {
    if (!userId) return;

    setData((current) => {
      if (current.userId !== userId) return current;

      return {
        ...current,
        notifications: current.notifications.map((n) => ({
          ...n,
          is_read: true,
        })),
      };
    });

    await markAllNotificationsRead(userId);
  }, [userId]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        loading,
        unreadCount,
        refresh,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export const useNotificationsContext = () => useContext(NotificationsContext);
