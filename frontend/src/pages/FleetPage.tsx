import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, CalendarCheck, RotateCcw } from 'lucide-react';
import { api } from '../lib/api';
import type { VehicleDto } from '../types/api';
import { VehicleCard } from '../components/common/VehicleCard';
import { localInputToIso, toLocalDateTimeInput } from '../lib/format';

export const FleetPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [fuelType, setFuelType] = useState(searchParams.get('fuelType') ?? '');
  const [transmission, setTransmission] = useState(searchParams.get('transmission') ?? '');
  const [status, setStatus] = useState(searchParams.get('status') ?? '');
  const [city, setCity] = useState(searchParams.get('city') ?? '');
  const [minSeats, setMinSeats] = useState('');

  // Optional live availability date check across the entire fleet
  const [pickupLocal, setPickupLocal] = useState(toLocalDateTimeInput(24));
  const [returnLocal, setReturnLocal] = useState(toLocalDateTimeInput(72));
  const [checkingDates, setCheckingDates] = useState(false);
  const [dateReasons, setDateReasons] = useState<Record<number, string>>({});
  const [datesChecked, setDatesChecked] = useState(false);

  const loadFleet = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.getVehicles({
        q: query || undefined,
        category: category || undefined,
        fuelType: fuelType || undefined,
        transmission: transmission || undefined,
        status: status || undefined,
        city: city || undefined,
        minSeats: minSeats ? Number(minSeats) : undefined,
      });
      setVehicles(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load fleet.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFleet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, fuelType, transmission, status, city, minSeats]);

  const checkLiveAvailability = async () => {
    setCheckingDates(true);
    setError(null);
    try {
      const pickupIso = localInputToIso(pickupLocal);
      const returnIso = localInputToIso(returnLocal);
      const results = await Promise.all(
        vehicles.map(async (v) => {
          const r = await api.checkAvailability(v.id, {
            pickupDateTime: pickupIso,
            returnDateTime: returnIso,
            adultsCount: 2,
            childrenCount: 0,
          });
          return { id: v.id, available: r.available, reason: r.reason };
        })
      );
      const map: Record<number, string> = {};
      results.forEach((r) => {
        if (!r.available) map[r.id] = r.reason;
      });
      setDateReasons(map);
      setDatesChecked(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Date availability check failed.');
    } finally {
      setCheckingDates(false);
    }
  };

  const resetFilters = () => {
    setQuery('');
    setCategory('');
    setFuelType('');
    setTransmission('');
    setStatus('');
    setCity('');
    setMinSeats('');
    setDateReasons({});
    setDatesChecked(false);
  };

  const filteredLocal = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter((v) =>
      `${v.make} ${v.model} ${v.variant} ${v.category} ${v.locationCity}`.toLowerCase().includes(q)
    );
  }, [vehicles, query]);

  return (
    <main className="page-shell">
      <div className="container">
        <div className="showroom-header-row">
          <div>
            <span className="eyebrow">Executive Fleet</span>
            <h1 className="section-heading">All Available &amp; Managed Vehicles</h1>
            <p className="section-subtitle">
              Search, filter by body style, fuel, transmission, or check live MySQL availability for your travel dates.
            </p>
          </div>
          <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
            Showing {filteredLocal.length} vehicles
          </span>
        </div>

        <section className="glass-panel filter-bar" aria-label="Fleet filters">
          <div className="filter-row">
            <div className="form-group">
              <label className="form-label" htmlFor="fleet-search-input">Search make, model, or city</label>
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-subtle)' }} />
                <input
                  id="fleet-search-input"
                  className="form-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="e.g. Thar, Innova, BMW, Mumbai..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fleet-category-select">Category</label>
              <select id="fleet-category-select" className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All Categories</option>
                <option value="SUV">SUV</option>
                <option value="Luxury SUV">Luxury SUV</option>
                <option value="MPV">MPV</option>
                <option value="Luxury MPV">Luxury MPV</option>
                <option value="Luxury Sedan">Luxury Sedan</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fleet-fuel-select">Fuel</label>
              <select id="fleet-fuel-select" className="form-select" value={fuelType} onChange={(e) => setFuelType(e.target.value)}>
                <option value="">Any Fuel</option>
                <option value="Diesel">Diesel</option>
                <option value="Petrol">Petrol</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fleet-trans-select">Transmission</label>
              <select id="fleet-trans-select" className="form-select" value={transmission} onChange={(e) => setTransmission(e.target.value)}>
                <option value="">Any Transmission</option>
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
                <option value="e-CVT">e-CVT</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fleet-status-select">Status</label>
              <select id="fleet-status-select" className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="AVAILABLE">Available</option>
                <option value="BOOKED">Booked</option>
                <option value="MAINTENANCE">Maintenance</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'flex-end', paddingTop: '0.6rem', borderTop: '1px solid var(--border-subtle)' }}>
            <div className="form-group" style={{ minWidth: 190, flex: 1 }}>
              <label className="form-label" htmlFor="fleet-pickup-dt">Pickup Date &amp; Time</label>
              <input id="fleet-pickup-dt" type="datetime-local" className="form-input" value={pickupLocal} onChange={(e) => setPickupLocal(e.target.value)} />
            </div>
            <div className="form-group" style={{ minWidth: 190, flex: 1 }}>
              <label className="form-label" htmlFor="fleet-return-dt">Return Date &amp; Time</label>
              <input id="fleet-return-dt" type="datetime-local" className="form-input" value={returnLocal} onChange={(e) => setReturnLocal(e.target.value)} />
            </div>
            <div className="form-group" style={{ minWidth: 130 }}>
              <label className="form-label" htmlFor="fleet-seats-select">Min Seats</label>
              <select id="fleet-seats-select" className="form-select" value={minSeats} onChange={(e) => setMinSeats(e.target.value)}>
                <option value="">Any</option>
                <option value="5">5+ Seats</option>
                <option value="7">7+ Seats</option>
              </select>
            </div>
            <div className="form-group" style={{ minWidth: 140 }}>
              <label className="form-label" htmlFor="fleet-city-select">City Hub</label>
              <select id="fleet-city-select" className="form-select" value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">All Cities</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Delhi NCR">Delhi NCR</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Goa">Goa</option>
                <option value="Pune">Pune</option>
                <option value="Jaipur">Jaipur</option>
              </select>
            </div>
            <button type="button" id="fleet-check-availability-btn" className="btn btn-primary" onClick={checkLiveAvailability} disabled={checkingDates}>
              <CalendarCheck size={16} />
              {checkingDates ? 'Checking...' : 'Check Live Dates'}
            </button>
            <button type="button" id="fleet-reset-btn" className="btn btn-ghost" onClick={resetFilters}>
              <RotateCcw size={15} /> Reset
            </button>
          </div>
          {datesChecked && (
            <div className="alert alert-info" style={{ padding: '0.65rem 0.95rem', fontSize: '0.82rem' }}>
              Live availability checked directly against MySQL bookings &amp; maintenance windows. Vehicles with conflicts are automatically locked.
            </div>
          )}
        </section>

        {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>{error}</div>}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem 0' }}>
            <div className="spinner" />
          </div>
        ) : filteredLocal.length === 0 ? (
          <div className="glass-panel" style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
            No vehicles match your current filters.
          </div>
        ) : (
          <div className="fleet-grid">
            {filteredLocal.map((v) => (
              <VehicleCard key={v.id} vehicle={v} unavailableReason={dateReasons[v.id]} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
