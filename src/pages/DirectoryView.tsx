import React from 'react';
import { MunicipioData } from '../types/edan';
import { MunicipalTable } from '../components/tables/MunicipalTable';

interface DirectoryViewProps {
  municipalities: MunicipioData[];
  onSelectMunicipio: (m: MunicipioData) => void;
}

export const DirectoryView: React.FC<DirectoryViewProps> = ({
  municipalities,
  onSelectMunicipio,
}) => {
  return (
    <div className="space-y-6">
      <MunicipalTable
        municipalities={municipalities}
        onSelectMunicipio={onSelectMunicipio}
      />
    </div>
  );
};
