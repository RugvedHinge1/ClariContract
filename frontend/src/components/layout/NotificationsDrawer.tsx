import { useState, useEffect } from "react";
import { Bell, CheckCircle, AlertCircle, FileText, Clock } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { getNotifications, markNotificationsRead, type Notification as APINotification } from "../../utils/api";

interface Notification {
  id: string;
  type: "success" | "warning" | "info";
  title: string;
  message: string;
  time: string;
  read: boolean;
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString();
}

function mapNotificationType(type: string): "success" | "warning" | "info" {
  if (type.includes("success") || type.includes("complete")) return "success";
  if (type.includes("warning") || type.includes("risk") || type.includes("alert")) return "warning";
  return "info";
}

export function NotificationsDrawer() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        setLoading(true);
        const response = await getNotifications();
        const transformed: Notification[] = response.notifications.map((n: APINotification) => ({
          id: n.id,
          type: mapNotificationType(n.type),
          title: n.title,
          message: n.body,
          time: formatTimeAgo(n.created_at),
          read: n.is_read,
        }));
        setNotifications(transformed);
      } catch (error: any) {
        console.error("Failed to fetch notifications:", error);
        // Use empty array on error
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllAsRead = async () => {
    try {
      await markNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success("All notifications marked as read");
    } catch (error: any) {
      toast.error("Failed to mark notifications as read");
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "success":
        return <CheckCircle className="w-5 h-5 text-chart-1" />;
      case "warning":
        return <AlertCircle className="w-5 h-5 text-risk-high" />;
      case "info":
        return <FileText className="w-5 h-5 text-primary" />;
      default:
        return <Bell className="w-5 h-5 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {unreadCount > 0 ? `${unreadCount} unread notifications` : "All caught up!"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={handleMarkAllAsRead}>
            Mark all as read
          </Button>
        )}
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="text-center py-8 text-muted-foreground">Loading notifications...</div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
          <Card
            key={notification.id}
            className={notification.read ? "opacity-60" : "border-primary/20"}
          >
            <CardContent className="p-4">
              <div className="flex gap-3">
                <div className="flex-shrink-0 mt-1">{getIcon(notification.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="font-semibold text-foreground text-sm">
                      {notification.title}
                    </h4>
                    {!notification.read && (
                      <Badge variant="default" className="bg-primary/10 text-primary border-primary/20 text-xs px-1.5 py-0">
                        New
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {notification.message}
                  </p>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span>{notification.time}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        </div>
      )}

      {/* Empty State (if no notifications) */}
      {!loading && notifications.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Bell className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2 text-foreground">No notifications</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            You're all caught up! We'll notify you when there's something new.
          </p>
        </div>
      )}
    </div>
  );
}

