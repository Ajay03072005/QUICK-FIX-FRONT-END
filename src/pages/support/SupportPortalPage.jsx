import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  LifeBuoy,
  Search,
  CheckCircle2,
  Send,
  Lock,
  RefreshCw,
  ArrowLeft,
  User,
  Calendar,
  Tag,
} from 'lucide-react';
import { supportApi } from '../../api/supportApi';
import { bookingApi } from '../../api/bookingApi';
import { useNotification } from '../../context/NotificationContext';
import EmptyState from '../../components/common/EmptyState';

export default function SupportPortalPage() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [bookingContext, setBookingContext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterRole, setFilterRole] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const [resolutionText, setResolutionText] = useState('');

  const { showToast } = useNotification();

  const selectTicket = async (ticket, openMobile = false) => {
    setSelectedTicket(ticket);
    if (openMobile) setMobileShowDetail(true);
    try {
      const msgList = await supportApi.getTicketMessages(ticket.uniqueId);
      setMessages(Array.isArray(msgList) ? msgList : []);
      if (ticket.booking?.uniqueId || ticket.bookingUniqueId) {
        try {
          const bkg = await bookingApi.getBookingById(ticket.booking?.uniqueId || ticket.bookingUniqueId);
          setBookingContext(bkg);
        } catch {
          setBookingContext(null);
        }
      } else {
        setBookingContext(null);
      }
    } catch {
      setMessages([]);
    }
  };

  const loadTickets = async () => {
    try {
      setLoading(true);
      const data = await supportApi.getAllTickets();
      const list = Array.isArray(data) ? data : [];
      setTickets(list);
      if (list.length > 0 && !selectedTicket) {
        selectTicket(list[0], false);
      }
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;
    try {
      setSending(true);
      const newMsg = await supportApi.addMessage(selectedTicket.uniqueId, {
        senderName: 'Support Agent',
        senderRole: 'SUPPORT',
        visibility: isInternal ? 'INTERNAL_NOTE' : 'PUBLIC',
        messageBody: replyText,
      });
      setMessages((prev) => [...prev, newMsg]);
      setReplyText('');
      showToast(isInternal ? 'Internal note saved' : 'Public reply sent', 'success');
    } catch (err) {
      showToast('Failed to send message: ' + (err.response?.data?.message || err.message), 'error');
    } finally {
      setSending(false);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!selectedTicket) return;
    try {
      const updated = await supportApi.updateTicketStatus(
        selectedTicket.uniqueId,
        newStatus,
        resolutionText
      );
      setSelectedTicket(updated);
      setTickets((prev) => prev.map((t) => (t.uniqueId === updated.uniqueId ? updated : t)));
      setResolutionText('');
      showToast(`Ticket marked ${newStatus}`, 'success');
    } catch {
      showToast('Could not update ticket status', 'error');
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const matchesStatus = filterStatus === 'ALL' || String(t.status).toUpperCase() === filterStatus;
    const isProviderTicket = Boolean(t.provider || String(t.requesterRole).toUpperCase() === 'PROVIDER');
    const matchesRole =
      filterRole === 'ALL' ||
      (filterRole === 'PROVIDER' && isProviderTicket) ||
      (filterRole === 'CUSTOMER' && !isProviderTicket);
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (t.subject || '').toLowerCase().includes(q) ||
      (t.uniqueId || '').toLowerCase().includes(q) ||
      (t.category || '').toLowerCase().includes(q);
    return matchesStatus && matchesRole && matchesQuery;
  });

  const getPriorityBadge = (priority) => {
    const p = String(priority || 'MEDIUM').toUpperCase();
    if (p === 'HIGH' || p === 'URGENT') {
      return 'bg-red-50 text-[#DC2626] border-red-200';
    }
    if (p === 'LOW') {
      return 'bg-slate-100 text-[#64748B] border-slate-200';
    }
    return 'bg-amber-50 text-amber-800 border-amber-200';
  };

  const openCount = tickets.filter((t) => String(t.status).toUpperCase() !== 'RESOLVED').length;
  const resolvedCount = tickets.filter((t) => String(t.status).toUpperCase() === 'RESOLVED').length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#14213D] text-white border-b border-white/10 px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center">
            <LifeBuoy className="w-5 h-5 text-[#F59E0B]" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight font-display">
              Quick-Fix Support Desk
            </h1>
            <p className="text-[10px] text-slate-400 hidden sm:block">
              Customer & Provider Escalation Management
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs">
            <span className="font-bold text-[#F59E0B]">{openCount} Open</span>
            <span className="text-slate-400">•</span>
            <span className="font-bold text-emerald-300">{resolvedCount} Resolved</span>
          </div>

          <button
            type="button"
            onClick={loadTickets}
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <Link
            to="/"
            className="px-3.5 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl text-xs font-bold transition"
          >
            Exit
          </Link>
        </div>
      </header>

      {/* Responsive Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Column 1: Ticket Queue */}
        <aside
          className={`lg:col-span-4 xl:col-span-3 bg-white border-r border-slate-200 p-4 space-y-4 overflow-y-auto ${
            mobileShowDetail ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search ticket ID or subject..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'OPEN', 'RESOLVED'].map((st) => (
              <button
                type="button"
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  filterStatus === st
                    ? 'bg-[#14213D] text-white'
                    : 'bg-[#F8FAFC] text-[#64748B] border border-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
            {['ALL', 'CUSTOMER', 'PROVIDER'].map((roleFilter) => (
              <button
                type="button"
                key={roleFilter}
                onClick={() => setFilterRole(roleFilter)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  filterRole === roleFilter && roleFilter !== 'ALL'
                    ? 'bg-[#2563EB] text-white'
                    : roleFilter === 'ALL' && filterRole === 'ALL'
                    ? 'hidden'
                    : 'bg-blue-50 text-[#2563EB]'
                }`}
              >
                {roleFilter}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-[#64748B]">Loading support queue...</div>
          ) : filteredTickets.length === 0 ? (
            <EmptyState
              icon={LifeBuoy}
              title="No matching tickets"
              description="Adjust your filters or wait for incoming customer and partner inquiries."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredTickets.map((t) => {
                const isSelected = selectedTicket?.uniqueId === t.uniqueId;
                return (
                  <button
                    type="button"
                    key={t.uniqueId}
                    onClick={() => selectTicket(t, true)}
                    className={`w-full text-left p-4 rounded-2xl border transition space-y-2 ${
                      isSelected
                        ? 'bg-blue-50/70 border-[#2563EB] ring-1 ring-[#2563EB]/20'
                        : 'bg-[#F8FAFC] border-slate-200/80 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span className="font-mono text-[#2563EB]">#{t.uniqueId}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full border ${
                          t.status === 'RESOLVED'
                            ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <h2 className="font-extrabold text-xs text-[#0F172A] line-clamp-2">{t.subject}</h2>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={`px-2 py-0.5 rounded-md border font-bold ${getPriorityBadge(t.priority)}`}>
                        {t.priority || 'MEDIUM'}
                      </span>
                      <span className="text-[#64748B]">
                        {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'Recent'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Column 2: Conversation Thread */}
        <section
          className={`lg:col-span-5 xl:col-span-6 flex flex-col min-h-[540px] bg-[#F8FAFC] border-r border-slate-200 ${
            mobileShowDetail ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {selectedTicket ? (
            <>
              <div className="p-5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowDetail(false)}
                    className="lg:hidden inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] mb-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Queue
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#2563EB]">
                      #{selectedTicket.uniqueId}
                    </span>
                    <span className="text-[11px] px-2.5 py-0.5 bg-[#F8FAFC] border border-slate-200 rounded-full text-[#0F172A] font-bold">
                      {selectedTicket.category || 'Support Inquiry'}
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A] truncate">
                    {selectedTicket.subject}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  {selectedTicket.status !== 'RESOLVED' ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus('RESOLVED')}
                      className="px-4 py-2 bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Mark Resolved
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus('OPEN')}
                      className="px-4 py-2 bg-[#F59E0B] hover:bg-amber-600 text-[#14213D] font-bold text-xs rounded-xl transition"
                    >
                      Reopen Case
                    </button>
                  )}
                </div>
              </div>

              {/* Conversation Thread */}
              <div className="flex-1 p-5 overflow-y-auto space-y-3.5">
                {messages.length === 0 ? (
                  <p className="text-xs text-[#64748B] text-center py-10">
                    No conversation messages posted on this ticket yet.
                  </p>
                ) : (
                  messages.map((m, idx) => {
                    const isNote = m.visibility === 'INTERNAL_NOTE';
                    const isAgent = m.senderRole === 'SUPPORT';
                    return (
                      <div
                        key={m.id || idx}
                        className={`p-4 rounded-2xl border max-w-xl ${
                          isNote
                            ? 'bg-amber-50 border-amber-200 text-amber-950 ml-auto'
                            : isAgent
                            ? 'bg-[#14213D] border-[#14213D] text-white ml-auto'
                            : 'bg-white border-slate-200 text-[#0F172A] mr-auto'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[10px] font-bold mb-1.5 opacity-80">
                          <span className="inline-flex items-center gap-1">
                            {isNote && <Lock className="w-3 h-3 text-[#F59E0B]" />}
                            {m.senderName} ({m.senderRole})
                          </span>
                          <span>{m.createdAt ? new Date(m.createdAt).toLocaleTimeString() : ''}</span>
                        </div>
                        <p className="text-xs leading-relaxed whitespace-pre-wrap">{m.messageBody}</p>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Reply Composer */}
              <form onSubmit={handleSendReply} className="p-4 bg-white border-t border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsInternal(false)}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs transition ${
                        !isInternal ? 'bg-[#2563EB] text-white' : 'bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      Public Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsInternal(true)}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs transition inline-flex items-center gap-1 ${
                        isInternal ? 'bg-[#F59E0B] text-[#14213D]' : 'bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      <Lock className="w-3 h-3" /> Internal Note
                    </button>
                  </div>

                  {selectedTicket.status !== 'RESOLVED' && (
                    <input
                      type="text"
                      placeholder="Optional resolution summary..."
                      value={resolutionText}
                      onChange={(e) => setResolutionText(e.target.value)}
                      className="text-xs px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  )}
                </div>

                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      isInternal
                        ? 'Write internal agent note (hidden from requester)...'
                        : 'Write helpful response to customer or provider...'
                    }
                    className="flex-1 bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="px-5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl font-bold text-xs disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                  >
                    <Send className="w-4 h-4" /> Send
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8">
              <EmptyState
                icon={LifeBuoy}
                title="Select a Support Ticket"
                description="Choose a case from the left queue to review message history and booking details."
              />
            </div>
          )}
        </section>

        {/* Column 3: Case Context Panel */}
        <aside className="lg:col-span-3 bg-white p-5 space-y-5 overflow-y-auto">
          <h2 className="text-xs font-extrabold text-[#64748B] uppercase tracking-wider">
            Requester & Booking Context
          </h2>

          {selectedTicket ? (
            <div className="space-y-4 text-xs">
              <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-slate-200/80 space-y-2">
                <span className="inline-flex items-center gap-1 font-bold text-[#64748B] text-[10px] uppercase">
                  <User className="w-3 h-3 text-[#2563EB]" /> Requester Profile
                </span>
                <div className="font-extrabold text-[#0F172A] text-sm">
                  {selectedTicket.customer?.firstName || selectedTicket.provider?.name || 'Quick-Fix User'}
                </div>
                <div className="text-[#64748B]">
                  {selectedTicket.customer?.phoneNumber || selectedTicket.provider?.phoneNumber || 'Phone unavailable'}
                </div>
              </div>

              {bookingContext ? (
                <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-slate-200/80 space-y-2">
                  <span className="inline-flex items-center gap-1 font-bold text-[#64748B] text-[10px] uppercase">
                    <Tag className="w-3 h-3 text-[#F59E0B]" /> Linked Booking
                  </span>
                  <div className="font-mono font-extrabold text-[#2563EB]">
                    #{bookingContext.bookingUniqueId}
                  </div>
                  <div className="font-bold text-[#0F172A]">{bookingContext.serviceName}</div>
                  <div className="text-[#64748B]">Provider: {bookingContext.providerName || 'Unassigned'}</div>
                  <div className="text-[#64748B] flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {bookingContext.bookingDate}
                  </div>
                  <div className="font-extrabold text-[#14213D] pt-1 border-t border-slate-200/70 tabular-nums">
                    Total: ₹{bookingContext.totalAmount || bookingContext.totalPrice || 0} • {bookingContext.status}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/70 text-[#64748B]">
                  No specific booking linked to this inquiry.
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">Select a ticket to inspect requester details.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
