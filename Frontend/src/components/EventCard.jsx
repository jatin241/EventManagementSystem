import { useState } from 'react';
import { CalendarDays, MapPin, Users, Minus, Plus, Ticket } from 'lucide-react';
import {
  formatCurrency,
  formatDateTime,
  getCategoryStyle,
} from '../utils/formatters';

export default function EventCard({ event, onBook }) {
  const [tickets, setTickets] = useState(1);
  const [booking, setBooking] = useState(false);

  const hasStarted = new Date(event.dateTime) <= new Date();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut || booking;

  const maxSelectable = Math.max(1, event.seatsAvailable);
  const effectiveTickets = Math.min(Math.max(1, tickets), maxSelectable);

  async function handleBookClick() {
    if (isDisabled) return;
    setBooking(true);
    try {
      await onBook(event.id, effectiveTickets);
      setTickets(1);
    } finally {
      setBooking(false);
    }
  }

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryStyle(
              event.category
            )}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold text-slate-900">{event.name}</h3>

        <div className="mt-3 space-y-1.5 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            <span
              className={
                isSoldOut
                  ? 'font-semibold text-rose-600'
                  : event.seatsAvailable <= 10
                    ? 'font-semibold text-amber-600'
                    : ''
              }
            >
              {isSoldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-xs text-slate-500">Ticket Price</span>
            <p className="text-lg font-bold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          {!isSoldOut && !hasStarted && (
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => setTickets((t) => Math.max(1, t - 1))}
                disabled={effectiveTickets <= 1 || booking}
                className="rounded p-1 text-slate-600 hover:bg-white disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="number"
                min={1}
                max={event.seatsAvailable}
                value={effectiveTickets}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setTickets(Number.isNaN(val) ? 1 : val);
                }}
                aria-label="Number of tickets"
                className="w-10 bg-transparent text-center text-sm font-semibold text-slate-800 focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() =>
                  setTickets((t) => Math.min(event.seatsAvailable, t + 1))
                }
                disabled={effectiveTickets >= event.seatsAvailable || booking}
                className="rounded p-1 text-slate-600 hover:bg-white disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={handleBookClick}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          <Ticket className="h-4 w-4" />
          <span>
            {hasStarted
              ? 'Event Started'
              : isSoldOut
                ? 'Sold Out'
                : booking
                  ? 'Booking...'
                  : `Book ${effectiveTickets} (${formatCurrency(
                      event.ticketPrice * effectiveTickets
                    )})`}
          </span>
        </button>
      </div>
    </article>
  );
}
