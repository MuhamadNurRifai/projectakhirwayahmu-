import React, { FC, useState, useRef, useEffect } from "react";
import { JSX } from "react";
import { useNotification } from "@/contexts/NotificationContext";
import { useNavigate } from "react-router-dom";
import NotificationItem from "@/components/NotificationItem";

const ActionCard = React.forwardRef<HTMLButtonElement, {
  title: string;
  icon: JSX.Element;
  onClick?: () => void;
  badgeCount?: number;
}>(({ title, icon, onClick, badgeCount }, ref) => (
  <button
    ref={ref}
    onClick={onClick}
    className="relative bg-white w-full sm:w-auto shadow-sm rounded-xl p-5 border border-transparent hover:border-gray-200 hover:shadow-md transition flex items-center gap-3 text-left"
  >
    <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gray-100 relative">
      {icon}
      {badgeCount && badgeCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
          {badgeCount}
        </span>
      )}
    </span>
    <span className="text-sm font-medium text-gray-700">{title}</span>
  </button>
));

interface TopQuickActionsProps {
  onCreateProject?: () => void;
}

const TopQuickActions: FC<TopQuickActionsProps> = () => {
  const { notifications, markAsRead } = useNotification();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();

  // hitung notifikasi unread
  const unreadCount = notifications.filter((n) => !n.read).length;

  // Update position saat dropdown dibuka
  useEffect(() => {
    if (open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPosition({
        top: rect.bottom + 8,
        left: rect.left
      });
    }
  }, [open]);

  const handleClick = (n: any) => {
    // ✅ tandai notif sudah dibaca
    markAsRead(n.id);

    // ✅ navigasi ke halaman tujuan (default ke /tasks)
    if (n.path) {
      navigate(n.path);
    } else {
      navigate("/tasks");
    }

    // ✅ tutup dropdown
    setOpen(false);
  };

  return (
    <div className="flex flex-col sm:flex-row gap-3 relative z-[9999]">
      {/* Tombol Notification */}
      <ActionCard
        ref={buttonRef}
        title="Notification"
        icon={
          <svg viewBox="0 0 24 24" className="w-5 h-5">
            <path d="M12 22a2 2 0 0 0 2-2H10a2 2 0 0 0 2 2Zm6-6V11a6 6 0 1 0-12 0v5L4 18v1h16v-1l-2-2Z" />
          </svg>
        }
        badgeCount={unreadCount}
        onClick={() => setOpen(!open)}
      />

      {/* Dropdown daftar notifikasi */}
      {open && (
        <>
          {/* Backdrop untuk memastikan dropdown di atas semua elemen */}
          <div className="fixed inset-0 z-[9998]" onClick={() => setOpen(false)} />
          <div 
            className="fixed bg-white shadow-lg rounded-lg space-y-2 max-h-40 overflow-y-auto pr-1 w-72 z-[9999] p-3"
            style={{
              top: `${position.top}px`,
              left: `${position.left}px`
            }}
          >
          <h3 className="font-semibold mb-2 text-sm">Pemberitahuan</h3>
          {notifications.length === 0 ? (
            <p className="text-gray-500 text-xs">Belum ada notifikasi</p>
          ) : (
            <ul className="space-y-2">
              {[...notifications].reverse().map((n) => (
                <NotificationItem
                  key={n.id}
                  id={n.id}
                  message={n.message}
                  read={n.read}
                  onClick={() => handleClick(n)}
                />
              ))}
            </ul>
          )}
          </div>
        </>
      )}
    </div>
  );
};

export default TopQuickActions;
