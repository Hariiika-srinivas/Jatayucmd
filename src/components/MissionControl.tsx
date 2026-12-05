import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Building2,
  CheckCircle2,
  History,
  Hospital,
  MapPin,
  Satellite,
  ShieldAlert,
  Waves,
  Users,
} from 'lucide-react';
import {
  BUILDING_ASSESSMENTS,
  DISASTER_EVENTS,
  PRIORITY_ZONES,
} from '../data/disasterData';
import {
  BuildingDamageItem,
  DisasterEvent,
  PriorityZone,
} from '../types';
import {GoogleSatelliteMap} from './GoogleSatelliteMap';
import {PlaceSearchBox, SelectedLocation} from './PlaceSearchBox';

interface MissionControlProps {
  currentEvent: DisasterEvent;
  onSelectEvent: (ev: DisasterEvent) => void;
  onSelectBuildingModal: (b: BuildingDamageItem) => void;
}

export const MissionControl: React.FC<MissionControlProps> = ({
  currentEvent,
  onSelectEvent,
  onSelectBuildingModal,
}) => {
  const zones = useMemo(
    () => PRIORITY_ZONES[currentEvent.id] || [],
    [currentEvent.id]
  );
  const buildings = useMemo(
    () => BUILDING_ASSESSMENTS.filter(b => b.event_id === currentEvent.id),
    [currentEvent.id]
  );

  const [selectedZone, setSelectedZone] = useState<PriorityZone | null>(
    zones[0] || null
  );
  const [focusedBuilding, setFocusedBuilding] =
    useState<BuildingDamageItem | null>(null);
  const [searchedLocation, setSearchedLocation] =
    useState<SelectedLocation | null>(null);
  const [cameraTarget, setCameraTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    ts: number;
  } | null>(null);

  useEffect(() => {
    setSelectedZone(zones[0] || null);
    setFocusedBuilding(null);
    setSearchedLocation(null);
    setCameraTarget({
      lat: currentEvent.center_lat,
      lng: currentEvent.center_lon,
      zoom: currentEvent.zoom,
      ts: Date.now(),
    });
  }, [currentEvent, zones]);

  const handleZoneFocus = (zone: PriorityZone) => {
    setSelectedZone(zone);
    setFocusedBuilding(null);
    setCameraTarget({
      lat: zone.center.lat,
      lng: zone.center.lng,
      zoom: 16,
      ts: Date.now(),
    });
  };

  const handleBuildingFocus = (b: BuildingDamageItem) => {
    setFocusedBuilding(b);
    setCameraTarget({
      lat: b.lat,
      lng: b.lon,
      zoom: 19,
      ts: Date.now(),
    });
  };

  const handlePlaceSelect = (loc: SelectedLocation) => {
    setSearchedLocation(loc);
    setFocusedBuilding(null);
    setCameraTarget({
      lat: loc.lat,
      lng: loc.lng,
      zoom: 18,
      ts: Date.now(),
    });
  };

  const switchMode = (category: 'LATEST_OBSERVATION' | 'NORMAL_CONDITIONS' | 'HISTORICAL_REPLAY') => {
    if (category === 'LATEST_OBSERVATION') {
      const target =
        DISASTER_EVENTS.find(e => e.id === 'E0_JK_LATEST_2026') ||
        DISASTER_EVENTS[0];
      onSelectEvent(target);
    } else if (category === 'NORMAL_CONDITIONS') {
      const target = DISASTER_EVENTS.find(e => e.id === 'E0_JK_NORMAL_2026');
      if (target) onSelectEvent(target);
    } else {
      const target = DISASTER_EVENTS.find(e => e.id === 'E_HIST_JK_2014');
      if (target) onSelectEvent(target);
    }
  };

  const totalFloodArea = zones.reduce((acc, z) => acc + z.flood_area_sqkm, 0);
  const totalPop = zones.reduce((acc, z) => acc + z.exposed_population, 0);
  const totalBuildings = zones.reduce((acc, z) => acc + z.exposed_buildings, 0);
  const totalHospitals = zones.reduce(
    (acc, z) => acc + z.critical_facilities.hospitals,
    0
  );
  const totalBridges = zones.reduce(
    (acc, z) => acc + z.critical_facilities.bridges_submerged,
    0
  );
  const p1Zones = zones.filter(z => z.priority === 'P1').length;

  const activeCategory = currentEvent.event_category;

  return (
    <div className="space-y-4 pb-10">
      {/* Operational Mode Bar + Google Places Search (No Data Collection / Upload) */}
      <div className="bg-[#0F0F12] border border-[#26262E] rounded-xl p-3.5 space-y-3 text-xs text-[#F4F4F5]">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-[#26262E]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono-code uppercase text-[#A1A1AA] mr-1 hidden sm:inline">
              Analysis Mode:
            </span>
            <button
              type="button"
              onClick={() => switchMode('LATEST_OBSERVATION')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors text-xs cursor-pointer ${
                activeCategory === 'LATEST_OBSERVATION' &&
                !currentEvent.is_normal_no_flood
                  ? 'bg-[#E10600] text-white'
                  : 'bg-[#17171C] text-[#A1A1AA] hover:text-white border border-[#26262E]'
              }`}
            >
              <Satellite className="w-3.5 h-3.5" />
              <span>Latest Satellite (J&amp;K)</span>
            </button>

            <button
              type="button"
              onClick={() => switchMode('NORMAL_CONDITIONS')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors text-xs cursor-pointer ${
                currentEvent.is_normal_no_flood
                  ? 'bg-[#00E676]/20 text-[#00E676] border border-[#00E676]'
                  : 'bg-[#17171C] text-[#A1A1AA] hover:text-white border border-[#26262E]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Normal Conditions (No Flood)</span>
            </button>

            <button
              type="button"
              onClick={() => switchMode('HISTORICAL_REPLAY')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors text-xs cursor-pointer ${
                activeCategory === 'HISTORICAL_REPLAY'
                  ? 'bg-[#B388FF]/20 text-[#B388FF] border border-[#B388FF]'
                  : 'bg-[#17171C] text-[#A1A1AA] hover:text-white border border-[#26262E]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Historical Replay (2014)</span>
            </button>
          </div>

          <PlaceSearchBox onSelectLocation={handlePlaceSelect} />
        </div>

        {/* Metadata Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-[#17171C]/70 p-2.5 rounded-lg border border-[#26262E]">
          <div>
            <span className="text-[10px] text-[#A1A1AA] font-mono-code uppercase block">
              Imagery &amp; Sensor Stack
            </span>
            <span className="font-semibold text-white truncate block">
              {currentEvent.data_source_meta.primary_sensor}
            </span>
            <span className="text-[10px] text-[#4DD0E1] font-mono-code">
              {currentEvent.data_source_meta.spatial_resolution}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-[#A1A1AA] font-mono-code uppercase block">
              Observation Timestamp
            </span>
            <span className="font-mono-code text-white font-medium block">
              {currentEvent.data_source_meta.acquisition_time}
            </span>
            <span className="text-[10px] text-[#A1A1AA]">
              Mode: {currentEvent.observation_badge}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-[#A1A1AA] font-mono-code uppercase block">
              Affected Region &amp; Coverage
            </span>
            <span className="font-medium text-white truncate block">
              {currentEvent.location_name}
            </span>
            <span className="text-[10px] text-[#A1A1AA] font-mono-code">
              AOI Footprint: {currentEvent.data_source_meta.coverage_area_sqkm} km²
            </span>
          </div>
        </div>
      </div>

      {/* 6-Card KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-[#0F0F12] border border-[#26262E] p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#A1A1AA] flex items-center justify-between">
            <span>Flood Extent</span>
            <Waves className="w-3.5 h-3.5 text-[#00E5FF]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-white mt-1">
            {totalFloodArea.toFixed(1)}{' '}
            <span className="text-xs text-[#A1A1AA] font-normal">km²</span>
          </p>
          <p className="text-[10px] text-[#00E676] mt-0.5">Sentinel-1 + NISAR</p>
        </div>

        <div className="bg-[#0F0F12] border border-[#26262E] p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#A1A1AA] flex items-center justify-between">
            <span>Exposed Pop.</span>
            <Users className="w-3.5 h-3.5 text-[#E10600]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-white mt-1">
            {totalPop.toLocaleString()}
          </p>
          <p className="text-[10px] text-[#A1A1AA] mt-0.5">Affected Residents</p>
        </div>

        <div className="bg-[#0F0F12] border border-[#26262E] p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#A1A1AA] flex items-center justify-between">
            <span>Exposed Bldgs</span>
            <Building2 className="w-3.5 h-3.5 text-[#FF8F00]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-white mt-1">
            {totalBuildings.toLocaleString()}
          </p>
          <p className="text-[10px] text-[#A1A1AA] mt-0.5">
            {buildings.length} Detailed Footprints
          </p>
        </div>

        <div className="bg-[#0F0F12] border border-[#26262E] p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#A1A1AA] flex items-center justify-between">
            <span>Medical Triage</span>
            <Hospital className="w-3.5 h-3.5 text-[#FF1744]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-[#FF1744] mt-1">
            {totalHospitals}{' '}
            <span className="text-xs text-[#A1A1AA] font-normal">Hospitals</span>
          </p>
          <p className="text-[10px] text-[#FF1744] mt-0.5">Access Compromised</p>
        </div>

        <div className="bg-[#0F0F12] border border-[#26262E] p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#A1A1AA] flex items-center justify-between">
            <span>Bridges Cut</span>
            <AlertTriangle className="w-3.5 h-3.5 text-[#FF8F00]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-[#FF8F00] mt-1">
            {totalBridges}{' '}
            <span className="text-xs text-[#A1A1AA] font-normal">Cut Off</span>
          </p>
          <p className="text-[10px] text-[#A1A1AA] mt-0.5">Arterial Corridors</p>
        </div>

        <div className="bg-[#0F0F12] border border-[#E10600]/40 p-3.5 rounded-xl">
          <p className="text-[11px] font-mono-code uppercase text-[#FF2A1F] flex items-center justify-between font-bold">
            <span>Critical (P1)</span>
            <AlertOctagon className="w-3.5 h-3.5 text-[#FF1744]" />
          </p>
          <p className="text-2xl font-bold font-mono-code text-white mt-1">
            {p1Zones}{' '}
            <span className="text-xs text-[#A1A1AA] font-normal">Zones</span>
          </p>
          <p className="text-[10px] text-[#FF1744] mt-0.5">Priority Response</p>
        </div>
      </div>

      {/* Main 12-Col GIS Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <GoogleSatelliteMap
          currentEvent={currentEvent}
          zones={zones}
          buildings={buildings}
          selectedZone={selectedZone}
          onSelectZone={handleZoneFocus}
          focusedBuilding={focusedBuilding}
          onFocusBuilding={setFocusedBuilding}
          onOpenBuildingModal={onSelectBuildingModal}
          searchedLocation={searchedLocation}
          cameraTarget={cameraTarget}
        />

        {/* Right 4-Col: Priority Zones & Affected Buildings Inspector */}
        <div className="lg:col-span-4 flex flex-col bg-[#0F0F12] border border-[#26262E] rounded-xl overflow-hidden shadow-2xl max-h-[720px]">
          <div className="bg-[#17171C] border-b border-[#26262E] px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#E10600]" />
              <h2 className="text-xs font-bold text-white uppercase tracking-wider font-display">
                Affected Zones &amp; Buildings
              </h2>
            </div>
            <span className="text-[10px] font-mono-code text-[#A1A1AA]">
              Click to Zoom on Satellite
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {/* Priority Zones */}
            <div className="space-y-2">
              <p className="text-[10px] font-mono-code uppercase text-[#A1A1AA] tracking-wider">
                Priority Affected Zones ({zones.length})
              </p>
              {zones.map(zone => {
                const isSelected = selectedZone?.id === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => handleZoneFocus(zone)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#17171C] border-[#E10600]'
                        : 'bg-[#17171C]/50 border-[#26262E] hover:border-[#3A3A46]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-white text-xs truncate">
                        {zone.zone_name}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono-code font-bold shrink-0 ${
                          zone.priority === 'P1'
                            ? 'bg-[#FF1744] text-white'
                            : zone.priority === 'NOMINAL'
                            ? 'bg-[#00E676] text-black'
                            : 'bg-[#FF8F00] text-black'
                        }`}
                      >
                        {zone.priority} · {zone.severity_score}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A1A1AA] leading-snug mb-2">
                      {zone.primary_threat}
                    </p>
                    <div className="flex items-center gap-3 text-[10px] font-mono-code text-[#A1A1AA]">
                      <span className="text-[#00E5FF]">
                        {zone.flood_area_sqkm} km²
                      </span>
                      <span>·</span>
                      <span>{zone.exposed_buildings} bldgs</span>
                      <span>·</span>
                      <span>{zone.exposed_population.toLocaleString()} pop</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Affected Building Footprints */}
            <div className="space-y-2 pt-2 border-t border-[#26262E]">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-mono-code uppercase text-[#A1A1AA] tracking-wider">
                  Building Footprints ({buildings.length})
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setCameraTarget({
                      lat: currentEvent.center_lat,
                      lng: currentEvent.center_lon,
                      zoom: currentEvent.zoom,
                      ts: Date.now(),
                    })
                  }
                  className="text-[10px] font-mono-code text-[#4DD0E1] hover:underline cursor-pointer"
                >
                  Reset View
                </button>
              </div>

              {buildings.length === 0 ? (
                <div className="p-3 rounded-lg bg-[#17171C]/40 border border-[#26262E] text-[11px] text-[#A1A1AA]">
                  {currentEvent.is_normal_no_flood
                    ? 'No building damage flagged under normal hydrological conditions.'
                    : 'Tier-1 wide-area SAR event. Use "Probe Area" or Location Search on Google Maps to inspect local buildings directly on satellite imagery.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {buildings.map(b => {
                    const isFocused = focusedBuilding?.id === b.id;
                    const badgeColor =
                      b.damage_class === 'destroyed'
                        ? 'text-[#FF1744] border-[#FF1744]/50 bg-[#FF1744]/10'
                        : b.damage_class === 'major'
                        ? 'text-[#FF8F00] border-[#FF8F00]/50 bg-[#FF8F00]/10'
                        : b.damage_class === 'minor'
                        ? 'text-[#FFD600] border-[#FFD600]/50 bg-[#FFD600]/10'
                        : 'text-[#00E676] border-[#00E676]/50 bg-[#00E676]/10';

                    return (
                      <div
                        key={b.id}
                        className={`p-2.5 rounded-lg border transition-colors ${
                          isFocused
                            ? 'bg-[#17171C] border-[#4DD0E1]'
                            : 'bg-[#17171C]/50 border-[#26262E]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-white">
                              {b.address_label}
                            </p>
                            <p className="text-[10px] font-mono-code text-[#A1A1AA]">
                              {b.structure_type} · {b.footprint_area_m2} m² ·{' '}
                              {(b.confidence * 100).toFixed(0)}% conf
                            </p>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[9px] font-mono-code font-bold uppercase shrink-0 ${badgeColor}`}
                          >
                            {b.damage_class}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => handleBuildingFocus(b)}
                            className="flex-1 px-2 py-1 rounded bg-[#0F0F12] hover:bg-[#26262E] border border-[#26262E] text-[10px] font-mono-code text-[#4DD0E1] flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>Zoom Satellite (19x)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectBuildingModal(b)}
                            className="px-2.5 py-1 rounded bg-[#E10600] hover:bg-[#FF2A1F] text-white text-[10px] font-semibold cursor-pointer"
                          >
                            Inspect
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
