import { useState, useEffect } from "react";
import { Bell, Settings } from "lucide-react";
import { Button } from "../ui/button";
import { ThemeToggle } from "../ui/theme-toggle";
import { Drawer } from "../ui/drawer";
import { NotificationsDrawer } from "./NotificationsDrawer";
import { SettingsDrawer } from "./SettingsDrawer";
import { Badge } from "../ui/badge";
import { getNotifications } from "../../utils/api";

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const fetchNotificationCount = async () => {
    try {
      const response = await getNotifications();
      const unreadCount = response.notifications.filter((n) => !n.is_read).length;
      setUnreadNotifications(unreadCount);
    } catch (error) {
      // Silently fail - badge will just not show
      setUnreadNotifications(0);
    }
  };

  useEffect(() => {
    fetchNotificationCount();
    
    // Refresh count periodically
    const interval = setInterval(fetchNotificationCount, 30000); // Every 30 seconds
    
    return () => clearInterval(interval);
  }, []);

  const handleNotificationsClose = () => {
    setNotificationsOpen(false);
    // Refresh count when drawer closes (in case notifications were marked as read)
    fetchNotificationCount();
  };

  return (
    <>
      <header className="sticky top-0 z-10 glass-card border-b border-border px-6 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">{title}</h2>
            {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setNotificationsOpen(true)}
              >
                <Bell className="w-5 h-5" />
              </Button>
              {unreadNotifications > 0 && (
                <Badge
                  variant="default"
                  className="absolute -top-1 -right-1 h-5 min-w-5 flex items-center justify-center p-0 text-xs bg-primary text-primary-foreground"
                >
                  {unreadNotifications}
                </Badge>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Notifications Drawer */}
      <Drawer
        open={notificationsOpen}
        onClose={handleNotificationsClose}
        title="Notifications"
        side="right"
      >
        <NotificationsDrawer />
      </Drawer>

      {/* Settings Drawer */}
      <Drawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Settings"
        side="right"
      >
        <SettingsDrawer />
      </Drawer>
    </>
  );
}

