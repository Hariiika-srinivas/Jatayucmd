import React from 'react';
import {FileText, Printer, X} from 'lucide-react';
import {BUILDING_ASSESSMENTS, PRIORITY_ZONES} from '../data/disasterData';
import {AlertDispatchItem, DisasterEvent} from '../types';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentEvent: DisasterEvent;
  sharedAlerts: AlertDispatchItem[];
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  currentEvent,
  sharedAlerts,
}) => {
  if (!isOpen) return null;

  const zones = PRIORITY_ZONES[currentEvent.id] || [];
  const buildings = BUILDING_ASSESSMENTS.filter(
    b => b.event_id === currentEvent.id
  );

  const totalFloodArea = zones.reduce((acc, z) => acc + z.flood_area_sqkm, 0);
  const totalPop = zones.reduce((acc, z) => acc + z.exposed_population, 0);
  const totalBldgs = zones.reduce((acc, z) => acc + z.exposed_buildings, 0);
  const totalHospitals = zones.reduce(
    (acc, z) => acc + z.critical_facilities.hospitals,
    0
  );
  const totalBridges = zones.reduce(
    (acc, z) => acc + z.critical_facilities.bridges_submerged,
    0
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0F0F12] border border-[#26262E] rounded-xl max-w-4xl w-full max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header Bar */}
        <div className="p-4 bg-[#17171C] border-b border-[#26262E] flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#E10600]" />
            <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider">
              Rapid Situation Assessment Report
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E10600] hover:bg-[#FF2A1F] text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report"
              className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-[#26262E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-[#F4F4F5] print:text-black print:bg-white">
          {/* Document Masthead */}
          <div className="border-b-2 border-[#E10600] pb-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-mono-code uppercase tracking-widest text-[#E10600] font-bold">
                JATAYU GIS &amp; SATELLITE COMMAND CENTER
              </p>
              <h1 className="text-xl font-bold font-display text-white print:text-black mt-1">
                {currentEvent.name}
              </h1>
              <p className="text-xs text-[#A1A1AA] print:text-gray-700 mt-1">
                {currentEvent.location_name} · {currentEvent.country}
              </p>
            </div>

            <div className="text-right font-mono-code text-[11px] space-y-0.5">
              <p>
                <span className="text-[#A1A1AA] print:text-gray-600">Event ID:</span>{' '}
                {currentEvent.id}
              </p>
              <p>
                <span className="text-[#A1A1AA] print:text-gray-600">Acquisition:</span>{' '}
                {currentEvent.data_source_meta.acquisition_time}
              </p>
              <p>
                <span className="text-[#A1A1AA] print:text-gray-600">Sensors:</span>{' '}
                {currentEvent.data_source_meta.primary_sensor}
              </p>
            </div>
          </div>

          {/* Executive Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-[#17171C] print:bg-gray-100 border border-[#26262E] print:border-gray-300 rounded-lg p-3">
              <p className="text-[10px] font-mono-code uppercase text-[#A1A1AA] print:text-gray-600">
                Flood Extent
              </p>
              <p className="text-lg font-bold font-mono-code text-white print:text-black mt-0.5">
                {totalFloodArea.toFixed(1)} km²
              </p>
            </div>
            <div className="bg-[#17171C] print:bg-gray-100 border border-[#26262E] print:border-gray-300 rounded-lg p-3">
              <p className="text-[10px] font-mono-code uppercase text-[#A1A1AA] print:text-gray-600">
                Exposed Pop.
              </p>
              <p className="text-lg font-bold font-mono-code text-white print:text-black mt-0.5">
                {totalPop.toLocaleString()}
              </p>
            </div>
            <div className="bg-[#17171C] print:bg-gray-100 border border-[#26262E] print:border-gray-300 rounded-lg p-3">
              <p className="text-[10px] font-mono-code uppercase text-[#A1A1AA] print:text-gray-600">
                Exposed Bldgs
              </p>
              <p className="text-lg font-bold font-mono-code text-white print:text-black mt-0.5">
                {totalBldgs.toLocaleString()}
              </p>
            </div>
            <div className="bg-[#17171C] print:bg-gray-100 border border-[#26262E] print:border-gray-300 rounded-lg p-3">
              <p className="text-[10px] font-mono-code uppercase text-[#A1A1AA] print:text-gray-600">
                Hospitals Impacted
              </p>
              <p className="text-lg font-bold font-mono-code text-[#FF1744] mt-0.5">
                {totalHospitals}
              </p>
            </div>
            <div className="bg-[#17171C] print:bg-gray-100 border border-[#26262E] print:border-gray-300 rounded-lg p-3">
              <p className="text-[10px] font-mono-code uppercase text-[#A1A1AA] print:text-gray-600">
                Bridges Cut Off
              </p>
              <p className="text-lg font-bold font-mono-code text-[#FF8F00] mt-0.5">
                {totalBridges}
              </p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#D4D4D8] print:text-gray-800">
            {currentEvent.description}
          </p>

          {/* Priority Zones Breakdown */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider font-display text-white print:text-black border-b border-[#26262E] print:border-gray-300 pb-1.5">
              1. Priority Affected Sectors ({zones.length})
            </h3>
            <div className="space-y-2">
              {zones.map(z => (
                <div
                  key={z.id}
                  className="bg-[#17171C] print:bg-gray-50 border border-[#26262E] print:border-gray-300 rounded-lg p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white print:text-black">
                      [{z.priority}] {z.zone_name}
                    </span>
                    <span className="font-mono-code text-[11px] text-[#00E5FF] print:text-blue-700">
                      Severity {z.severity_score}/100 · {z.flood_area_sqkm} km² ·{' '}
                      {z.exposed_buildings} bldgs
                    </span>
                  </div>
                  <p className="text-[#A1A1AA] print:text-gray-700">
                    {z.plain_language_summary}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Building Footprints Summary */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider font-display text-white print:text-black border-b border-[#26262E] print:border-gray-300 pb-1.5">
              2. Inspected Building Footprints ({buildings.length})
            </h3>
            {buildings.length === 0 ? (
              <p className="text-[#A1A1AA] print:text-gray-600">
                No damaged building footprints cataloged for this scenario.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b border-[#26262E] print:border-gray-300 text-[#A1A1AA] print:text-gray-600 font-mono-code uppercase">
                      <th className="py-2 pr-3">Structure</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3">Area</th>
                      <th className="py-2 pr-3">Damage Class</th>
                      <th className="py-2">Recommended Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#26262E] print:divide-gray-200">
                    {buildings.map(b => (
                      <tr key={b.id}>
                        <td className="py-2 pr-3 font-semibold text-white print:text-black">
                          {b.address_label}
                          <span className="block text-[10px] font-mono-code text-[#A1A1AA] print:text-gray-500 font-normal">
                            {b.lat.toFixed(5)}°N, {b.lon.toFixed(5)}°E
                          </span>
                        </td>
                        <td className="py-2 pr-3">{b.structure_type}</td>
                        <td className="py-2 pr-3 font-mono-code">
                          {b.footprint_area_m2} m²
                        </td>
                        <td className="py-2 pr-3 font-mono-code font-bold uppercase">
                          {b.damage_class}
                        </td>
                        <td className="py-2 text-[#D4D4D8] print:text-gray-800">
                          {b.recommended_response}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Dispatched Bulletins */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider font-display text-white print:text-black border-b border-[#26262E] print:border-gray-300 pb-1.5">
              3. Active Emergency Dispatches ({sharedAlerts.length})
            </h3>
            <div className="space-y-1.5">
              {sharedAlerts.map(a => (
                <div
                  key={a.id}
                  className="flex items-start justify-between gap-4 bg-[#17171C]/60 print:bg-gray-50 border border-[#26262E] print:border-gray-300 rounded px-3 py-2 text-[11px]"
                >
                  <div>
                    <span className="font-mono-code font-bold text-[#4DD0E1] print:text-blue-700 mr-2">
                      {a.id} [{a.priority}]
                    </span>
                    <span className="font-semibold text-white print:text-black">
                      {a.zone_name}
                    </span>
                    <p className="text-[#A1A1AA] print:text-gray-700 mt-0.5">
                      {a.summary}
                    </p>
                  </div>
                  <span className="font-mono-code text-[10px] text-[#A1A1AA] print:text-gray-600 shrink-0">
                    {a.target_agency}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Disclaimer Footer */}
          <div className="pt-4 border-t border-[#26262E] print:border-gray-300 text-[10px] text-[#A1A1AA] print:text-gray-600">
            Disclaimer: Satellite flood delineations and structural classifications support rapid emergency prioritization and require on-site engineering verification prior to demolition or structural clearance.
          </div>
        </div>
      </div>
    </div>
  );
};
