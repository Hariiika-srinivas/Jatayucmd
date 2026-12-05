import React from 'react';
import {Map as GoogleMap, AdvancedMarker} from '@vis.gl/react-google-maps';
import {
  AlertOctagon,
  AlertTriangle,
  Building2,
  Hospital,
  MapPin,
  Users,
  Waves,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BUILDING_ASSESSMENTS,
  PRIORITY_ZONES,
  RAINFALL_SERIES,
} from '../data/disasterData';
import {BuildingDamageItem, DisasterEvent} from '../types';

interface FindingsViewProps {
  currentEvent: DisasterEvent;
  selectedBuildingForModal: BuildingDamageItem | null;
  onSelectBuilding: (b: BuildingDamageItem) => void;
  onCloseBuildingModal: () => void;
  onJumpToMap: () => void;
}

export const FindingsView: React.FC<FindingsViewProps> = ({
  currentEvent,
  selectedBuildingForModal,
  onSelectBuilding,
  onCloseBuildingModal,
  onJumpToMap,
}) => {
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
  const p1Count = zones.filter(z => z.priority === 'P1').length;

  const zoneChartData = zones.map(z => ({
    name: z.zone_name.split(' ')[0],
    area: z.flood_area_sqkm,
    score: z.severity_score,
  }));

  const classCounts = {'no-damage': 0, minor: 0, major: 0, destroyed: 0};
  buildings.forEach(b => {
    classCounts[b.damage_class] = (classCounts[b.damage_class] || 0) + 1;
  });

  const pieData = [
    {name: 'No Damage', value: classCounts['no-damage'], color: '#00E676'},
    {name: 'Minor', value: classCounts.minor, color: '#FFD600'},
    {name: 'Major', value: classCounts.major, color: '#FF8F00'},
    {name: 'Destroyed', value: classCounts.destroyed, color: '#FF1744'},
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6 pb-12">
      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-[#0F0F12] border border-[#26262E] p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#A1A1AA] flex items-center justify-between">
            <span>Flood Extent</span>
            <Waves className="w-3.5 h-3.5 text-[#00E5FF]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-white mt-1">
            {totalFloodArea.toFixed(1)}{' '}
            <span className="text-xs text-[#A1A1AA]">km²</span>
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-[#26262E] p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#A1A1AA] flex items-center justify-between">
            <span>Exposed Pop.</span>
            <Users className="w-3.5 h-3.5 text-[#E10600]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-white mt-1">
            {totalPop.toLocaleString()}
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-[#26262E] p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#A1A1AA] flex items-center justify-between">
            <span>Exposed Bldgs</span>
            <Building2 className="w-3.5 h-3.5 text-[#FF8F00]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-white mt-1">
            {totalBldgs.toLocaleString()}
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-[#26262E] p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#A1A1AA] flex items-center justify-between">
            <span>Medical Triage</span>
            <Hospital className="w-3.5 h-3.5 text-[#FF1744]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-[#FF1744] mt-1">
            {totalHospitals}
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-[#26262E] p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#A1A1AA] flex items-center justify-between">
            <span>Bridges Cut</span>
            <AlertTriangle className="w-3.5 h-3.5 text-[#FF8F00]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-[#FF8F00] mt-1">
            {totalBridges}
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-[#E10600]/40 p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#FF2A1F] flex items-center justify-between font-bold">
            <span>Critical (P1)</span>
            <AlertOctagon className="w-3.5 h-3.5 text-[#FF1744]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-white mt-1">
            {p1Count} Zones
          </p>
        </div>
      </div>

      {/* Ranked Affected Zones Table */}
      <div className="bg-[#0F0F12] border border-[#26262E] rounded-xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-[#26262E] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white font-heading tracking-wide flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-[#E10600]" />
              <span>Ranked Affected Zones (Priority P1 / P2)</span>
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Weighted severity heuristic: 30% extent + 30% population + 20% infrastructure + 20% accessibility.
            </p>
          </div>
          <span className="text-xs font-mono-code text-[#A1A1AA]">
            Total Zones: {zones.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#17171C] text-[#A1A1AA] font-mono-code uppercase text-[10px] border-b border-[#26262E]">
              <tr>
                <th className="py-2.5 px-4">Priority</th>
                <th className="py-2.5 px-4">Zone Name</th>
                <th className="py-2.5 px-4 text-right">Severity</th>
                <th className="py-2.5 px-4 text-right">Flood Extent</th>
                <th className="py-2.5 px-4 text-right">Exposed Pop.</th>
                <th className="py-2.5 px-4 text-right">Exposed Bldgs</th>
                <th className="py-2.5 px-4">Critical Facilities</th>
                <th className="py-2.5 px-4">Primary Threat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26262E]">
              {zones.map(z => {
                const isP1 = z.priority === 'P1';
                return (
                  <tr key={z.id} className="hover:bg-[#17171C] transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono-code font-bold ${
                          isP1
                            ? 'bg-[#FF1744] text-white'
                            : z.priority === 'NOMINAL'
                            ? 'bg-[#00E676] text-black'
                            : 'bg-[#FF8F00] text-black'
                        }`}
                      >
                        {z.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-white">
                      {z.zone_name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-code font-bold">
                      <span className={isP1 ? 'text-[#FF1744]' : 'text-[#FF8F00]'}>
                        {z.severity_score}
                      </span>
                      <span className="text-[#71717A] text-[10px]">/100</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-code text-[#00E5FF]">
                      {z.flood_area_sqkm} km²
                    </td>
                    <td className="py-3 px-4 text-right font-mono-code text-white">
                      {z.exposed_population.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-code text-[#A1A1AA]">
                      {z.exposed_buildings}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[11px] font-mono-code">
                      {z.critical_facilities.hospitals > 0 && (
                        <span className="text-[#FF1744] font-bold mr-2">
                          {z.critical_facilities.hospitals} Hosp.
                        </span>
                      )}
                      {z.critical_facilities.bridges_submerged > 0 && (
                        <span className="text-[#FF8F00] font-semibold mr-2">
                          {z.critical_facilities.bridges_submerged} Bridges
                        </span>
                      )}
                      {z.critical_facilities.hospitals === 0 &&
                        z.critical_facilities.bridges_submerged === 0 && (
                          <span className="text-[#71717A]">None</span>
                        )}
                    </td>
                    <td className="py-3 px-4 text-[#A1A1AA] max-w-xs truncate">
                      {z.primary_threat}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Building Footprints Assessment Grid */}
      <div className="bg-[#0F0F12] border border-[#26262E] rounded-xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-[#26262E] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white font-heading tracking-wide flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#E10600]" />
              <span>Affected Building Footprints &amp; Damage Assessment</span>
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Click any structure to open the high-resolution crop &amp; live Google Maps Satellite inspection modal.
            </p>
          </div>
          <button
            type="button"
            onClick={onJumpToMap}
            className="px-3 py-1.5 rounded-lg bg-[#17171C] hover:bg-[#26262E] border border-[#26262E] text-xs font-medium text-[#4DD0E1] cursor-pointer"
          >
            View All on Google Maps
          </button>
        </div>

        {buildings.length === 0 ? (
          <div className="p-6 text-xs text-[#A1A1AA]">
            No damaged building footprints cataloged for this region. Use Mission Control&apos;s Google Maps Satellite Probe to inspect structures manually.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
            {buildings.map(b => {
              const badgeStyle =
                b.damage_class === 'destroyed'
                  ? 'bg-[#FF1744] text-white'
                  : b.damage_class === 'major'
                  ? 'bg-[#FF8F00] text-black'
                  : b.damage_class === 'minor'
                  ? 'bg-[#FFD600] text-black'
                  : 'bg-[#00E676] text-black';
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBuilding(b)}
                  className="text-left bg-[#17171C] border border-[#26262E] hover:border-[#E10600] rounded-xl overflow-hidden transition-colors cursor-pointer flex flex-col"
                >
                  <div className="relative h-40 w-full bg-black overflow-hidden">
                    <img
                      src={b.crop_image_url}
                      alt={b.address_label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase ${badgeStyle}`}
                    >
                      {b.damage_class}
                    </span>
                  </div>
                  <div className="p-3.5 space-y-1.5 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-white text-sm truncate">
                        {b.address_label}
                      </h3>
                      <span className="text-[10px] font-mono-code text-[#4DD0E1] shrink-0">
                        {b.footprint_area_m2} m²
                      </span>
                    </div>
                    <p className="text-[11px] font-mono-code text-[#A1A1AA]">
                      {b.building_id} · {b.lat.toFixed(4)}°N, {b.lon.toFixed(4)}°E
                    </p>
                    <p className="text-xs text-[#A1A1AA] line-clamp-2">
                      {b.exposure_note}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-[#0F0F12] border border-[#26262E] p-4 rounded-xl">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider font-display mb-1">
            Flood Extent by Zone (km²)
          </h3>
          <p className="text-[11px] text-[#A1A1AA] mb-4">
            Delineated inundation footprint per priority sector.
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneChartData} margin={{top: 10, right: 10, left: -20, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#26262E" />
                <XAxis dataKey="name" stroke="#A1A1AA" fontSize={11} tickLine={false} />
                <YAxis stroke="#A1A1AA" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#17171C',
                    borderColor: '#26262E',
                    color: '#F4F4F5',
                    borderTop: '2px solid #E10600',
                  }}
                />
                <Bar dataKey="area" fill="#00B8D4" radius={[4, 4, 0, 0]} name="Flood Area (km²)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0F0F12] border border-[#26262E] p-4 rounded-xl">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider font-display mb-1">
            Damage Class Distribution
          </h3>
          <p className="text-[11px] text-[#A1A1AA] mb-4">
            Surveyed buildings grouped by xBD damage class.
          </p>
          <div className="h-48 w-full flex items-center justify-center">
            {pieData.length === 0 ? (
              <p className="text-xs text-[#71717A]">No damaged buildings in baseline mode</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#17171C',
                      borderColor: '#26262E',
                      color: '#F4F4F5',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-3 text-[10px] font-mono-code mt-1">
            {pieData.map(item => (
              <span key={item.name} className="flex items-center gap-1.5 text-[#F4F4F5]">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{backgroundColor: item.color}}
                />
                {item.name}: {item.value}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-[#0F0F12] border border-[#26262E] p-4 rounded-xl">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider font-display mb-1">
            72h Catchment Rainfall Surge
          </h3>
          <p className="text-[11px] text-[#A1A1AA] mb-4">
            Cumulative rainfall (mm) against 120mm flash flood threshold.
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={RAINFALL_SERIES} margin={{top: 10, right: 10, left: -20, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#26262E" />
                <XAxis dataKey="time" stroke="#A1A1AA" fontSize={10} tickLine={false} />
                <YAxis stroke="#A1A1AA" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#17171C',
                    borderColor: '#26262E',
                    color: '#F4F4F5',
                  }}
                />
                <ReferenceLine
                  y={120}
                  stroke="#FF1744"
                  strokeDasharray="3 3"
                  label={{value: '120mm Threshold', fill: '#FF1744', fontSize: 10}}
                />
                <Area
                  type="monotone"
                  dataKey="cumulative"
                  stroke="#E10600"
                  fill="rgba(225, 6, 0, 0.25)"
                  name="Cumulative (mm)"
                />
                <Area
                  type="monotone"
                  dataKey="mm"
                  stroke="#00B8D4"
                  fill="rgba(0, 184, 212, 0.2)"
                  name="Interval (mm)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Building Inspection Modal (Crop + Live Google Maps Satellite Close-up) */}
      {selectedBuildingForModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0F0F12] border border-[#26262E] rounded-xl max-w-4xl w-full overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
            <div className="p-4 bg-[#17171C] border-b border-[#26262E] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white font-display text-sm">
                  Building Inspection: {selectedBuildingForModal.address_label}
                </h3>
                <p className="text-[11px] font-mono-code text-[#A1A1AA]">
                  {selectedBuildingForModal.building_id} ·{' '}
                  {selectedBuildingForModal.lat.toFixed(6)}°N,{' '}
                  {selectedBuildingForModal.lon.toFixed(6)}°E
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseBuildingModal}
                className="p-1 text-[#A1A1AA] hover:text-white rounded-lg hover:bg-[#26262E] cursor-pointer"
                aria-label="Close building inspection"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4">
              {/* Side-by-Side: Damage Crop vs Live Google Maps Satellite Zoom-19 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono-code uppercase text-[#A1A1AA]">
                    High-Resolution Damage Assessment Crop
                  </p>
                  <div className="h-64 w-full bg-black rounded-lg overflow-hidden border border-[#26262E]">
                    <img
                      src={selectedBuildingForModal.crop_image_url}
                      alt="Building damage close-up"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono-code uppercase text-[#4DD0E1] flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>Live Google Maps Satellite View (Zoom 19 · 45° Tilt)</span>
                  </p>
                  <div className="h-64 w-full rounded-lg overflow-hidden border border-[#26262E]">
                    <GoogleMap
                      mapId="DEMO_MAP_ID"
                      defaultCenter={{
                        lat: selectedBuildingForModal.lat,
                        lng: selectedBuildingForModal.lon,
                      }}
                      defaultZoom={19}
                      defaultTilt={45}
                      mapTypeId="hybrid"
                      gestureHandling="greedy"
                      disableDefaultUI
                      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                      style={{width: '100%', height: '100%'}}
                    >
                      <AdvancedMarker
                        position={{
                          lat: selectedBuildingForModal.lat,
                          lng: selectedBuildingForModal.lon,
                        }}
                      >
                        <div className="w-5 h-5 rounded-full bg-[#E10600] border-2 border-white shadow-lg" />
                      </AdvancedMarker>
                    </GoogleMap>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-[#17171C] p-3 rounded-lg border border-[#26262E]">
                  <p className="text-[#A1A1AA] text-[10px] uppercase font-mono-code">
                    Damage Classification
                  </p>
                  <p className="font-bold uppercase text-white mt-0.5">
                    {selectedBuildingForModal.damage_class} (
                    {(selectedBuildingForModal.confidence * 100).toFixed(1)}%)
                  </p>
                </div>
                <div className="bg-[#17171C] p-3 rounded-lg border border-[#26262E]">
                  <p className="text-[#A1A1AA] text-[10px] uppercase font-mono-code">
                    Structure Type
                  </p>
                  <p className="font-bold text-white mt-0.5">
                    {selectedBuildingForModal.structure_type}
                  </p>
                </div>
                <div className="bg-[#17171C] p-3 rounded-lg border border-[#26262E]">
                  <p className="text-[#A1A1AA] text-[10px] uppercase font-mono-code">
                    Footprint Area
                  </p>
                  <p className="font-bold text-[#4DD0E1] font-mono-code mt-0.5">
                    {selectedBuildingForModal.footprint_area_m2} m²
                  </p>
                </div>
              </div>

              <div className="bg-[#17171C] p-3 rounded-lg border border-[#26262E] text-xs">
                <p className="text-[#A1A1AA] text-[10px] uppercase font-mono-code mb-1">
                  Observed Structural Indicators
                </p>
                <ul className="list-disc list-inside text-[#F4F4F5] space-y-0.5 text-[11px]">
                  {selectedBuildingForModal.detected_features.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#7A0A0A]/30 border border-[#E10600] p-3 rounded-lg text-xs">
                <p className="text-[#FF2A1F] font-bold text-[10px] uppercase font-mono-code mb-0.5">
                  Recommended Field Action
                </p>
                <p className="text-[#F4F4F5] text-[11px]">
                  {selectedBuildingForModal.recommended_response}
                </p>
              </div>
            </div>

            <div className="p-3 bg-[#17171C] border-t border-[#26262E] flex justify-end">
              <button
                type="button"
                onClick={onCloseBuildingModal}
                className="px-4 py-1.5 bg-[#26262E] hover:bg-[#383842] text-white rounded-lg text-xs font-medium cursor-pointer"
              >
                Close Inspection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
