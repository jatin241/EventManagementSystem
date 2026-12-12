import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, CalendarX2 } from 'lucide-react';
import { api } from './api/client';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AuthPage from './components/AuthPage';
import EventFilters from './components/EventFilters';
import EventCard from './components/EventCard';
import MyBookingsPage from './components/MyBookingsPage';
import AdminPanel from './components/AdminPanel';

const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export default function App() {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [feedback, setFeedback] = useState(null);

  function showMessage(type, text) {
    setFeedback({ type, text });
  }

  function handleApiError(err) {
    if (err.message.toLowerCase().includes('token') || err.message.includes('Authentication')) {
      logout();
      return;
    }
    showMessage('error', err.message);
  }

  const fetchEvents = useCallback(async (activeFilters = EMPTY_FILTERS) => {
    setLoadingEvents(true);
    try {
      const hasFilters = Object.values(activeFilters).some((v) => v !== '');
      const data = hasFilters
        ? await api.searchEvents(activeFilters)
        : await api.getUpcomingEvents();
      setEvents(data.events || []);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  const fetchBookings = useCallback(async () => {
    setLoadingBookings(true);
    try {
      const data = await api.getMyBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    setActiveTab('events');
    fetchEvents(EMPTY_FILTERS);
    fetchBookings();
  }, [isAuthenticated, fetchEvents, fetchBookings]);

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  async function handleBookTickets(eventId, tickets) {
    setFeedback(null);
    try {
      await api.bookTickets(eventId, tickets);
      showMessage('success', `Booked ${tickets} ticket(s) successfully!`);
      await Promise.all([fetchEvents(filters), fetchBookings()]);
    } catch (err) {
      handleApiError(err);
    }
  }

  async function handleCancelBooking(bookingId) {
    setFeedback(null);
    try {
      await api.cancelBooking(bookingId);
      showMessage('success', 'Booking cancelled and seats restored.');
      await Promise.all([fetchBookings(), fetchEvents(filters)]);
    } catch (err) {
      handleApiError(err);
    }
  }

  async function handleCreateEvent(payload) {
    setFeedback(null);
    try {
      await api.createEvent(payload);
      showMessage('success', 'Event created successfully.');
      await fetchEvents(filters);
    } catch (err) {
      handleApiError(err);
      throw err;
    }
  }

  async function handleUpdateEvent(eventId, payload) {
    setFeedback(null);
    try {
      await api.updateEvent(eventId, payload);
      showMessage('success', 'Event updated successfully.');
      await Promise.all([fetchEvents(filters), fetchBookings()]);
    } catch (err) {
      handleApiError(err);
      throw err;
    }
  }

  async function handleDeleteEvent(eventId) {
    setFeedback(null);
    try {
      await api.deleteEvent(eventId);
      showMessage('success', 'Event deleted.');
      await Promise.all([fetchEvents(filters), fetchBookings()]);
    } catch (err) {
      handleApiError(err);
    }
  }

  async function handleAddSeats(eventId, seats) {
    setFeedback(null);
    try {
      await api.addSeats(eventId, seats);
      showMessage('success', `Added ${seats} seats.`);
      await fetchEvents(filters);
    } catch (err) {
      handleApiError(err);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setFeedback(null);
          setActiveTab(tab);
          if (tab === 'bookings') fetchBookings();
          if (tab === 'events' || tab === 'admin') fetchEvents(filters);
        }}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {feedback && (
          <div
            className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'events' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Upcoming Events
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Browse live events, filter by category or price, and book seats instantly.
              </p>
            </div>

            <EventFilters
              filters={filters}
              onChange={setFilters}
              onSearch={() => fetchEvents(filters)}
              onReset={() => {
                setFilters(EMPTY_FILTERS);
                fetchEvents(EMPTY_FILTERS);
              }}
              loading={loadingEvents}
            />

            {loadingEvents ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Loading upcoming events...
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <CalendarX2 className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-semibold text-slate-800">
                  No matching upcoming events
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Try clearing your filters or check back later for new events.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onBook={handleBookTickets}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                My Bookings
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Track your reservations and cancel eligible bookings before event start.
              </p>
            </div>
            <MyBookingsPage
              bookings={bookings}
              loading={loadingBookings}
              onCancel={handleCancelBooking}
            />
          </div>
        )}

        {activeTab === 'admin' && isAdmin && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Admin Dashboard
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Create, update, delete events, and manage seat inventory.
              </p>
            </div>
            <AdminPanel
              events={events}
              onCreateEvent={handleCreateEvent}
              onUpdateEvent={handleUpdateEvent}
              onDeleteEvent={handleDeleteEvent}
              onAddSeats={handleAddSeats}
            />
          </div>
        )}
      </main>
    </div>
  );
}
