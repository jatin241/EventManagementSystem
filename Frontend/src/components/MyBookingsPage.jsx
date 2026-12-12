import { useState } from 'react';
import { CalendarDays, MapPin, Ticket, XCircle, BookmarkCheck } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function MyBookingsPage({ bookings, loading, onCancel }) {
  const [cancellingId, setCancellingId] = useState(null);

  async function handleCancelClick(bookingId) {
    setCancellingId(bookingId);
    try {
      await onCancel(bookingId);
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading your bookings...
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <BookmarkCheck className="mx-auto h-10 w-10 text-slate-300" />
        <h3 className="mt-3 text-base font-semibold text-slate-800">
          No bookings yet
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Head over to Upcoming Events to reserve tickets for your next show.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const event = booking.event;
        const eventHasStarted = event
          ? new Date(event.dateTime) <= new Date()
          : true;
        const canCancel = booking.status === 'confirmed' && !eventHasStarted;

        return (
          <div
            key={booking.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    booking.status === 'confirmed'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {booking.status}
                </span>
                {event?.eventCode && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                    {event.eventCode}
                  </span>
                )}
              </div>

              <h3 className="text-lg font-bold text-slate-900">
                {event ? event.name : 'Event unavailable'}
              </h3>

              {event && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {event.venue}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 text-slate-400" />
                    {formatDateTime(event.dateTime)}
                  </span>
                </div>
              )}

              <p className="text-xs text-slate-500">
                Booked on {formatDateTime(booking.bookedAt)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
              <div className="text-left sm:text-right">
                <p className="inline-flex items-center gap-1 text-sm font-medium text-slate-700">
                  <Ticket className="h-4 w-4 text-indigo-500" />
                  <span>
                    {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                  </span>
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {formatCurrency(booking.totalPrice)}
                </p>
              </div>

              {canCancel && (
                <button
                  type="button"
                  disabled={cancellingId === booking.id}
                  onClick={() => handleCancelClick(booking.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4" />
                  <span>
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                  </span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
