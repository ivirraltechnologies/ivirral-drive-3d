export function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatDateTimeIST(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(d);
}

export function toLocalDateTimeInput(offsetHoursFromNow: number): string {
  const d = new Date(Date.now() + offsetHoursFromNow * 3600_000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function localInputToIso(local: string): string {
  const d = new Date(local);
  return d.toISOString();
}

export const INDIAN_HUBS = [
  'Mumbai Airport (BOM T2)',
  'Worli Sea Face Flagship Hub, Mumbai',
  'Bandra Kurla Complex (BKC), Mumbai',
  'Kempegowda Airport (BLR)',
  'UB City Concierge Lounge, Bengaluru',
  'IGI Airport (DEL T3), New Delhi',
  'The Oberoi / DLF CyberHub, Gurugram',
  'Rajiv Gandhi Airport (HYD)',
  'Goa Mopa Airport (GOX)',
  'Pune Airport / Koregaon Park',
  'Jaipur International Airport (JAI)',
  'Chennai Airport (MAA)',
];
