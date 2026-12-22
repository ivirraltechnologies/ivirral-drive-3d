import React, { useState } from 'react';
import { X, Upload } from 'lucide-react';
import type { VehicleDto, VehicleStatus, VehicleUpsertRequest } from '../../types/api';
import { api } from '../../lib/api';

interface AdminVehicleModalProps {
  vehicle: VehicleDto | null;
  onClose: () => void;
  onSaved: () => void;
}

export const AdminVehicleModal: React.FC<AdminVehicleModalProps> = ({ vehicle, onClose, onSaved }) => {
  const [make, setMake] = useState(vehicle?.make ?? '');
  const [model, setModel] = useState(vehicle?.model ?? '');
  const [variant, setVariant] = useState(vehicle?.variant ?? '');
  const [category, setCategory] = useState(vehicle?.category ?? 'SUV');
  const [modelYear, setModelYear] = useState(vehicle?.modelYear ?? 2025);
  const [registrationNumber, setRegistrationNumber] = useState(vehicle?.registrationNumber ?? '');
  const [seatingCapacity, setSeatingCapacity] = useState(vehicle?.seatingCapacity ?? 5);
  const [fuelType, setFuelType] = useState(vehicle?.fuelType ?? 'Diesel');
  const [transmission, setTransmission] = useState(vehicle?.transmission ?? 'Automatic');
  const [engineSpec, setEngineSpec] = useState(vehicle?.engineSpec ?? '');
  const [powerSpec, setPowerSpec] = useState(vehicle?.powerSpec ?? '');
  const [torqueSpec, setTorqueSpec] = useState(vehicle?.torqueSpec ?? '');
  const [mileageSpec, setMileageSpec] = useState(vehicle?.mileageSpec ?? '');
  const [luggageCapacity, setLuggageCapacity] = useState(vehicle?.luggageCapacity ?? '');
  const [dailyRate, setDailyRate] = useState(vehicle?.dailyRate ?? 8000);
  const [hourlyRate, setHourlyRate] = useState(vehicle?.hourlyRate ?? 700);
  const [chauffeurDailyFee, setChauffeurDailyFee] = useState(vehicle?.chauffeurDailyFee ?? 1800);
  const [securityDeposit, setSecurityDeposit] = useState(vehicle?.securityDeposit ?? 15000);
  const [status, setStatus] = useState<VehicleStatus>(vehicle?.status ?? 'AVAILABLE');
  const [featuredInShowroom, setFeaturedInShowroom] = useState(vehicle?.featuredInShowroom ?? false);
  const [showroomOrder, setShowroomOrder] = useState(vehicle?.showroomOrder ?? 10);
  const [defaultColorName, setDefaultColorName] = useState(vehicle?.defaultColorName ?? 'Obsidian Black');
  const [defaultColorHex, setDefaultColorHex] = useState(vehicle?.defaultColorHex ?? '#16181d');
  const [locationCity, setLocationCity] = useState(vehicle?.locationCity ?? 'Mumbai');
  const [primaryImageUrl, setPrimaryImageUrl] = useState(vehicle?.primaryImageUrl ?? '/images/fleet-luxury-suv.jpg');
  const [model3dUrl, setModel3dUrl] = useState(vehicle?.model3dUrl ?? '/models/mahindra-thar-roxx.glb');
  const [description, setDescription] = useState(vehicle?.description ?? '');

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: VehicleUpsertRequest = {
        make,
        model,
        variant,
        category,
        modelYear: Number(modelYear),
        registrationNumber,
        seatingCapacity: Number(seatingCapacity),
        fuelType,
        transmission,
        engineSpec,
        powerSpec,
        torqueSpec,
        mileageSpec,
        luggageCapacity,
        dailyRate: Number(dailyRate),
        hourlyRate: Number(hourlyRate),
        chauffeurDailyFee: Number(chauffeurDailyFee),
        securityDeposit: Number(securityDeposit),
        status,
        featuredInShowroom,
        showroomOrder: Number(showroomOrder),
        defaultColorName,
        defaultColorHex,
        availableColors: vehicle?.availableColors?.length
          ? vehicle.availableColors
          : [{ name: defaultColorName, hex: defaultColorHex }],
        model3dUrl,
        model3dIsPlaceholder: vehicle?.model3dIsPlaceholder ?? true,
        primaryImageUrl,
        galleryImages: vehicle?.galleryImages?.length ? vehicle.galleryImages : [primaryImageUrl],
        highlights: vehicle?.highlights ?? ['24/7 Concierge Support', 'Comprehensive Insurance'],
        locationCity,
        description,
      };
      if (vehicle) await api.adminUpdateVehicle(vehicle.id, payload);
      else await api.adminCreateVehicle(payload);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (kind: 'image' | 'model', file: File) => {
    if (!vehicle) return;
    setUploading(kind);
    setError(null);
    try {
      const updated =
        kind === 'image'
          ? await api.adminUploadImage(vehicle.id, file)
          : await api.adminUploadModel(vehicle.id, file);
      setPrimaryImageUrl(updated.primaryImageUrl);
      setModel3dUrl(updated.model3dUrl ?? '');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(null);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={vehicle ? 'Edit vehicle' : 'Add vehicle'}>
      <div className="modal-content">
        <div className="modal-header">
          <h3 style={{ fontSize: '1.35rem' }}>{vehicle ? `Edit ${vehicle.make} ${vehicle.model}` : 'Add Fleet Vehicle'}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

        {vehicle && (
          <div className="form-grid-2" style={{ marginBottom: '1.25rem', padding: '1rem', background: '#0b0d11', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> {uploading === 'image' ? 'Uploading...' : 'Upload Photo (JPG/PNG/WebP)'}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                hidden
                onChange={(e) => e.target.files?.[0] && handleFileUpload('image', e.target.files[0])}
              />
            </label>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> {uploading === 'model' ? 'Uploading...' : 'Upload 3D Model (.GLB/.GLTF)'}
              <input
                type="file"
                accept=".glb,.gltf"
                hidden
                onChange={(e) => e.target.files?.[0] && handleFileUpload('model', e.target.files[0])}
              />
            </label>
          </div>
        )}

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div className="form-grid-3">
            <div className="form-group"><label className="form-label">Make</label><input className="form-input" required value={make} onChange={(e) => setMake(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Model</label><input className="form-input" required value={model} onChange={(e) => setModel(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Variant</label><input className="form-input" required value={variant} onChange={(e) => setVariant(e.target.value)} /></div>
          </div>
          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="SUV">SUV</option>
                <option value="Luxury SUV">Luxury SUV</option>
                <option value="MPV">MPV</option>
                <option value="Luxury MPV">Luxury MPV</option>
                <option value="Luxury Sedan">Luxury Sedan</option>
              </select>
            </div>
            <div className="form-group"><label className="form-label">Registration</label><input className="form-input" required value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} placeholder="MH-01-IV-0011" /></div>
            <div className="form-group"><label className="form-label">Year</label><input type="number" className="form-input" required value={modelYear} onChange={(e) => setModelYear(Number(e.target.value))} /></div>
          </div>
          <div className="form-grid-3">
            <div className="form-group"><label className="form-label">Seating</label><input type="number" min={2} max={12} className="form-input" required value={seatingCapacity} onChange={(e) => setSeatingCapacity(Number(e.target.value))} /></div>
            <div className="form-group"><label className="form-label">Fuel</label><input className="form-input" required value={fuelType} onChange={(e) => setFuelType(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Transmission</label><input className="form-input" required value={transmission} onChange={(e) => setTransmission(e.target.value)} /></div>
          </div>
          <div className="form-grid-3">
            <div className="form-group"><label className="form-label">Daily Rate (INR)</label><input type="number" className="form-input" required value={dailyRate} onChange={(e) => setDailyRate(Number(e.target.value))} /></div>
            <div className="form-group"><label className="form-label">Hourly Rate (INR)</label><input type="number" className="form-input" required value={hourlyRate} onChange={(e) => setHourlyRate(Number(e.target.value))} /></div>
            <div className="form-group"><label className="form-label">Chauffeur / Day</label><input type="number" className="form-input" required value={chauffeurDailyFee} onChange={(e) => setChauffeurDailyFee(Number(e.target.value))} /></div>
          </div>
          <div className="form-grid-3">
            <div className="form-group"><label className="form-label">Deposit (INR)</label><input type="number" className="form-input" required value={securityDeposit} onChange={(e) => setSecurityDeposit(Number(e.target.value))} /></div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value as VehicleStatus)}>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="BOOKED">BOOKED</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
            </div>
            <div className="form-group"><label className="form-label">City Hub</label><input className="form-input" required value={locationCity} onChange={(e) => setLocationCity(e.target.value)} /></div>
          </div>
          <div className="form-grid-3">
            <div className="form-group"><label className="form-label">Engine</label><input className="form-input" value={engineSpec} onChange={(e) => setEngineSpec(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Power / Torque</label><input className="form-input" value={powerSpec} onChange={(e) => setPowerSpec(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Luggage</label><input className="form-input" value={luggageCapacity} onChange={(e) => setLuggageCapacity(e.target.value)} /></div>
          </div>
          <div className="form-grid-2">
            <div className="form-group"><label className="form-label">Primary Image URL</label><input className="form-input" required value={primaryImageUrl} onChange={(e) => setPrimaryImageUrl(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">3D Model (.glb) URL</label><input className="form-input" value={model3dUrl} onChange={(e) => setModel3dUrl(e.target.value)} /></div>
          </div>
          <div className="form-grid-3">
            <div className="form-group"><label className="form-label">Color Name</label><input className="form-input" required value={defaultColorName} onChange={(e) => setDefaultColorName(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Color Hex</label><input className="form-input" required value={defaultColorHex} onChange={(e) => setDefaultColorHex(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Showroom Order</label><input type="number" className="form-input" value={showroomOrder} onChange={(e) => setShowroomOrder(Number(e.target.value))} /></div>
          </div>
          <div className="form-grid-2">
            <div className="form-group"><label className="form-label">Torque Spec</label><input className="form-input" value={torqueSpec} onChange={(e) => setTorqueSpec(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Mileage Spec</label><input className="form-input" value={mileageSpec} onChange={(e) => setMileageSpec(e.target.value)} /></div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.86rem', color: 'var(--ink-silver)' }}>
            <input type="checkbox" checked={featuredInShowroom} onChange={(e) => setFeaturedInShowroom(e.target.checked)} />
            Feature inside flagship 3D Showroom
          </label>
          <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={description} onChange={(e) => setDescription(e.target.value)} /></div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Vehicle'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};
