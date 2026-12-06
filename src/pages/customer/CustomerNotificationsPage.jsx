import React, { useState, useEffect } from 'react';
import { Bell, ArrowRight } from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import EmptyState from '../../components/common/EmptyState';
import { customerApi } from '../../api/customerApi';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function CustomerNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user?.customerUniqueId) {
      setLoading(false);
      return;
    }
    customerApi
      .getNotifications(user.customerUniqueId)
      .then((list) => setNotifications(Array.isArray(list) ? list : []))
      .catch(() => setNotifications([]))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 max-w-3xl animate-fadeIn">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Notifications</h1>
          <p className="text-xs text-[#64748B]">Booking confirmations, technician arrivals, and schedule updates</p>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-[#64748B]">
            Loading alerts...
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up"
            description="Notifications about your active bookings and receipts will appear here."
            actionLabel="Browse Services"
            onAction={() => navigate('/services')}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs divide-y divide-slate-100 overflow-hidden">
            {notifications.map((notif) => (
              <div key={notif.id} className="p-5 flex items-start gap-4 hover:bg-[#F8FAFC] transition">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-1 min-w-0">
                  <div className="flex justify-between items-center gap-2">
                    <h2 className="font-bold text-[#0F172A] text-sm truncate">{notif.title}</h2>
                    <span className="text-[11px] text-[#64748B] shrink-0">{notif.timestamp}</span>
                  </div>
                  <p className="text-xs text-[#64748B] leading-relaxed">{notif.message}</p>
                  {notif.link && (
                    <Link
                      to={notif.link}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline pt-1"
                    >
                      Track Booking <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
