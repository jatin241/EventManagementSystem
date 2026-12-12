export function formatDateTime(isoString) {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(isoString));
}

export function formatCurrency(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function toLocalDateTimeInput(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

const CATEGORY_STYLES = {
  concert: 'bg-violet-100 text-violet-800 border-violet-200',
  conference: 'bg-sky-100 text-sky-800 border-sky-200',
  sports: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  theatre: 'bg-amber-100 text-amber-800 border-amber-200',
};

export function getCategoryStyle(category) {
  return (
    CATEGORY_STYLES[category?.toLowerCase()] ||
    'bg-slate-100 text-slate-700 border-slate-200'
  );
}
