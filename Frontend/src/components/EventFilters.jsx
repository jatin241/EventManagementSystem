import { Search, RotateCcw } from 'lucide-react';

export default function EventFilters({ filters, onChange, onSearch, onReset, loading }) {
  function handleField(field, value) {
    onChange({ ...filters, [field]: value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSearch();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <input
          type="text"
          value={filters.name}
          onChange={(e) => handleField('name', e.target.value)}
          placeholder="Search event name..."
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
        />

        <input
          type="text"
          value={filters.venue}
          onChange={(e) => handleField('venue', e.target.value)}
          placeholder="Venue..."
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
        />

        <select
          value={filters.category}
          onChange={(e) => handleField('category', e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
        >
          <option value="">All Categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>

        <input
          type="date"
          aria-label="Start date"
          value={filters.startDate}
          onChange={(e) => handleField('startDate', e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
        />

        <input
          type="date"
          aria-label="End date"
          value={filters.endDate}
          onChange={(e) => handleField('endDate', e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
        />

        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            value={filters.minPrice}
            onChange={(e) => handleField('minPrice', e.target.value)}
            placeholder="Min $"
            className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
          />
          <input
            type="number"
            min="0"
            value={filters.maxPrice}
            onChange={(e) => handleField('maxPrice', e.target.value)}
            placeholder="Max $"
            className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onReset}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Search Events</span>
        </button>
      </div>
    </form>
  );
}
