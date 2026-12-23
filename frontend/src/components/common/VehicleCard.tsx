import React from 'react';
import { Link } from 'react-router-dom';
import { Fuel, Gauge, Users, ArrowUpRight, Star } from 'lucide-react';
import type { VehicleDto } from '../../types/api';
import { formatINR } from '../../lib/format';
import { StatusBadge } from './StatusBadge';

interface VehicleCardProps {
  vehicle: VehicleDto;
  unavailableReason?: string;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({ vehicle, unavailableReason }) => {
  const blocked = vehicle.status === 'MAINTENANCE' || Boolean(unavailableReason);

  return (
    <article className="surface-card vehicle-card" id={`vehicle-card-${vehicle.slug}`}>
      <Link to={`/vehicles/${vehicle.slug}`} className="vehicle-card-media">
        <img src={vehicle.primaryImageUrl} alt={`${vehicle.make} ${vehicle.model}`} loading="lazy" />
        <div className="vehicle-card-status">
          <StatusBadge
            status={unavailableReason ? 'BOOKED' : vehicle.status}
            label={unavailableReason ? 'Unavailable for dates' : vehicle.status}
          />
        </div>
        <span className="vehicle-card-city">{vehicle.locationCity}</span>
      </Link>

      <div className="vehicle-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.6rem' }}>
          <div>
            <Link to={`/vehicles/${vehicle.slug}`}>
              <h3 style={{ fontSize: '1.22rem', fontWeight: 700 }}>
                {vehicle.make} {vehicle.model}
              </h3>
            </Link>
            <div className="vehicle-card-meta">
              {vehicle.variant} • {vehicle.category} • {vehicle.modelYear}
            </div>
          </div>
          {vehicle.featuredInShowroom && (
            <span
              title="Flagship Vehicle"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.28rem',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.65rem',
                color: 'var(--accent-orange-text)',
                whiteSpace: 'nowrap',
              }}
            >
              <Star size={12} /> Flagship
            </span>
          )}
        </div>

        <div className="vehicle-card-specs">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
            <Users size={14} color="#9299a8" /> {vehicle.seatingCapacity} Seats
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
            <Fuel size={14} color="#9299a8" /> {vehicle.fuelType}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem' }}>
            <Gauge size={14} color="#9299a8" /> {vehicle.transmission.split(' ').slice(0, 2).join(' ')}
          </span>
        </div>

        {unavailableReason && (
          <p style={{ fontSize: '0.78rem', color: '#fcd34d', marginTop: '0.7rem' }}>{unavailableReason}</p>
        )}

        <div className="vehicle-card-footer">
          <div>
            <div className="price-figure">{formatINR(vehicle.dailyRate)}</div>
            <div className="price-unit">per day • +{formatINR(vehicle.chauffeurDailyFee)} chauffeur</div>
          </div>

          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <Link to={`/vehicles/${vehicle.slug}`} className="btn btn-ghost btn-sm">
              Specs
            </Link>
            {blocked ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled
                id={`book-btn-disabled-${vehicle.slug}`}
              >
                Unavailable
              </button>
            ) : (
              <Link
                to={`/book?vehicle=${vehicle.slug}`}
                className="btn btn-primary btn-sm"
                id={`book-btn-${vehicle.slug}`}
              >
                Reserve <ArrowUpRight size={14} />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
