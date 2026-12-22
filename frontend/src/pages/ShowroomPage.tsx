import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { VehicleDto } from '../types/api';
import { ShowroomSection } from '../components/showroom/ShowroomSection';

export const ShowroomPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);

  useEffect(() => {
    api.getShowroomVehicles().then((sr) => {
      if (sr.length >= 2) {
        setVehicles(sr);
      } else {
        api.getVehicles().then((all) => setVehicles(all.slice(0, 4)));
      }
    });
  }, []);

  return (
    <main>
      <ShowroomSection vehicles={vehicles} standalone />
    </main>
  );
};
