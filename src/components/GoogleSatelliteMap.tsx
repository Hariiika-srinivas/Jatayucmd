import React, {useCallback, useEffect, useState} from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Building2,
  CheckCircle2,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Layers,
  MapPin,
  Maximize2,
  SlidersVertical,
} from 'lucide-react';
import {
  BuildingDamageItem,
  DamageClass,
  DisasterEvent,
  LatLngPoint,
  MapOverlayToggles,
  PriorityZone,
} from '../types';
import {GisCircle, GisPolygon, GisPolyline} from './GisOverlays';
import {SelectedLocation} from './PlaceSearchBox';

interface ProbeResult {
  lat: number;
  lng: number;
  label: string;
  elevationMeters: number | null;
  nearbyBuildings: {
    name: string;
    types: string[];
    address: string;
    lat: number;
    lng: number;
  }[];
  isLoading: boolean;
}

interface GoogleSatelliteMapProps {
  currentEvent: DisasterEvent;
  zones: PriorityZone[];
  buildings: BuildingDamageItem[];
  selectedZone: PriorityZone | null;
  onSelectZone: (zone: PriorityZone) => void;
  focusedBuilding: BuildingDamageItem | null;
  onFocusBuilding: (b: BuildingDamageItem | null) => void;
  onOpenBuildingModal: (b: BuildingDamageItem) => void;
  searchedLocation: SelectedLocation | null;
  cameraTarget: {lat: number; lng: number; zoom: number; ts: number} | null;
}

const DAMAGE_COLORS: Record<DamageClass, {bg: string; border: string; label: string}> = {
  destroyed: {bg: '#FF1744', border: '#FFFFFF', label: 'DESTROYED'},
  major: {bg: '#FF8F00', border: '#FFF3E0', label: 'MAJOR'},
  minor: {bg: '#FFD600', border: '#FFFDE7', label: 'MINOR'},
  'no-damage': {bg: '#00E676', border: '#E8F5E9', label: 'NO DAMAGE'},
};

const MapCameraController: React.FC<{
  target: {lat: number; lng: number; zoom: number; ts: number} | null;
  tilt: number;
}> = ({target, tilt}) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !target) return;
    map.panTo({lat: target.lat, lng: target.lng});
    map.setZoom(target.zoom);
  }, [map, target]);

  useEffect(() => {
    if (!map) return;
    map.setTilt(tilt);
  }, [map, tilt]);

  return null;
};

export const GoogleSatelliteMap: React.FC<GoogleSatelliteMapProps> = ({
  currentEvent,
  zones,
  buildings,
  selectedZone,
  onSelectZone,
  focusedBuilding,
  onFocusBuilding,
  onOpenBuildingModal,
  searchedLocation,
  cameraTarget,
}) => {
  const placesLib = useMapsLibrary('places');
  const elevationLib = useMapsLibrary('elevation');

  const [mapType, setMapType] = useState<'hybrid' | 'satellite' | 'terrain'>('hybrid');
  const [building3DTilt, setBuilding3DTilt] = useState(true);
  const [showSwipeMode, setShowSwipeMode] = useState(false);
  const [swipePercent, setSwipePercent] = useState(50);
  const [showLegend, setShowLegend] = useState(true);
  const [probeMode, setProbeMode] = useState(false);
  const [probeResult, setProbeResult] = useState<ProbeResult | null>(null);
  const [activeMarker, setActiveMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoBuilding, setInfoBuilding] = useState<BuildingDamageItem | null>(null);

  const [overlays, setOverlays] = useState<MapOverlayToggles>({
    floodExtent: true,
    nisarLayer: true,
    gfmOutline: true,
    buildingFootprints: true,
    damageHeatmap: true,
    severityZones: true,
    lifelines: true,
  });

  useEffect(() => {
    setShowSwipeMode(false);
    setInfoBuilding(null);
    setActiveMarker(null);
    setProbeResult(null);
  }, [currentEvent.id]);

  const inspectPointOnGoogleMaps = useCallback(
    async (lat: number, lng: number, label: string) => {
      setProbeResult({
        lat,
        lng,
        label,
        elevationMeters: null,
        nearbyBuildings: [],
        isLoading: true,
      });

      let elevationMeters: number | null = null;
      if (elevationLib) {
        try {
          const elevator = new elevationLib.ElevationService();
          const elevRes = await elevator.getElevationForLocations({
            locations: [{lat, lng}],
          });
          if (elevRes.results?.[0]) {
            elevationMeters = Math.round(elevRes.results[0].elevation);
          }
        } catch {
          // Elevation optional
        }
      }

      let nearbyBuildings: ProbeResult['nearbyBuildings'] = [];
      if (placesLib) {
        try {
          const res = await placesLib.Place.searchNearby({
            fields: ['displayName', 'formattedAddress', 'location', 'types'],
            locationRestriction: {
              center: {lat, lng},
              radius: 350,
            },
            maxResultCount: 6,
          });
          nearbyBuildings = (res.places || [])
            .filter(p => Boolean(p.location))
            .map(p => ({
              name: p.displayName || 'Structure',
              types: p.types || [],
              address: p.formattedAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
              lat: p.location!.lat(),
              lng: p.location!.lng(),
            }));
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          if (
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('OVER_QUERY_LIMIT')
          ) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        }
      }

      setProbeResult({
        lat,
        lng,
        label,
        elevationMeters,
        nearbyBuildings,
        isLoading: false,
      });
    },
    [elevationLib, placesLib]
  );

  useEffect(() => {
    if (searchedLocation) {
      void inspectPointOnGoogleMaps(
        searchedLocation.lat,
        searchedLocation.lng,
        searchedLocation.name
      );
    }
  }, [searchedLocation, inspectPointOnGoogleMaps]);

  const handleMapClick = useCallback(
    (ev: {detail: {latLng: google.maps.LatLngLiteral | null}}) => {
      if (!probeMode || !ev.detail.latLng) return;
      const {lat, lng} = ev.detail.latLng;
      void inspectPointOnGoogleMaps(
        lat,
        lng,
        `Manual Inspection (${lat.toFixed(4)}°, ${lng.toFixed(4)}°)`
      );
    },
    [probeMode, inspectPointOnGoogleMaps]
  );

  const handleMarkerSelect = useCallback(
    (
      b: BuildingDamageItem,
      markerEl: google.maps.marker.AdvancedMarkerElement | null
    ) => {
      setInfoBuilding(b);
      setActiveMarker(markerEl);
      onFocusBuilding(b);
    },
    [onFocusBuilding]
  );

  const activeLayerCount = Object.values(overlays).filter(Boolean).length;

  return (
    <div className="lg:col-span-8 flex flex-col bg-[#0F0F12] border border-[#26262E] rounded-xl overflow-hidden relative shadow-2xl min-h-[600px]">
      {/* Map Header Bar */}
      <div className="bg-[#17171C] border-b border-[#26262E] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-[#E10600] shrink-0" />
          <span className="font-semibold text-[#F4F4F5] uppercase tracking-wider font-display truncate">
            {currentEvent.location_name}
          </span>
          <span className="text-[#A1A1AA] hidden md:inline">·</span>
          <span className="font-mono-code text-[11px] text-[#A1A1AA] hidden md:inline whitespace-nowrap">
            {currentEvent.center_lat.toFixed(4)}°N, {currentEvent.center_lon.toFixed(4)}°E
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* Map Type Switcher */}
          <div className="flex items-center bg-[#0F0F12] border border-[#26262E] rounded-lg p-0.5 text-[11px] font-mono-code">
            {(['hybrid', 'satellite', 'terrain'] as const).map(type => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setMapType(type);
                  setShowSwipeMode(false);
                }}
                className={`px-2 py-0.5 rounded capitalize transition-colors cursor-pointer ${
                  mapType === type && !showSwipeMode
                    ? 'bg-[#E10600] text-white font-semibold'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {type === 'hybrid' ? 'Hybrid Sat' : type}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setBuilding3DTilt(v => !v)}
            title="Toggle 45° 3D Building Perspective on Satellite"
            className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              building3DTilt
                ? 'bg-[#17171C] border-[#4DD0E1] text-[#4DD0E1]'
                : 'bg-[#0F0F12] border-[#26262E] text-[#A1A1AA] hover:text-white'
            }`}
          >
            45° Bldg View
          </button>

          <button
            type="button"
            onClick={() => setProbeMode(v => !v)}
            title="Click anywhere on Google Maps to inspect buildings & elevation manually"
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              probeMode
                ? 'bg-[#E10600] border-[#E10600] text-white'
                : 'bg-[#0F0F12] border-[#26262E] text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{probeMode ? 'Probe Active' : 'Probe Area'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLegend(v => !v)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              showLegend
                ? 'bg-[#17171C] border-[#E10600] text-white'
                : 'bg-[#0F0F12] border-[#26262E] text-[#A1A1AA] hover:text-white'
            }`}
          >
            {showLegend ? (
              <EyeOff className="w-3.5 h-3.5 text-[#E10600]" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            <span>{showLegend ? 'Hide Legend' : 'Legend'}</span>
          </button>

          {!currentEvent.is_normal_no_flood && (
            <button
              type="button"
              onClick={() => setShowSwipeMode(v => !v)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                showSwipeMode
                  ? 'bg-[#E10600] border-[#E10600] text-white'
                  : 'bg-[#0F0F12] border-[#26262E] text-[#A1A1AA] hover:text-white'
              }`}
            >
              <SlidersVertical className="w-3.5 h-3.5" />
              <span>{showSwipeMode ? 'Back to Google Map' : '30cm Pre/Post Swipe'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Viewport: Google Maps Satellite OR 30cm Pre/Post Swipe */}
      <div className="flex-1 relative overflow-hidden bg-[#070708] min-h-[500px]">
        {/* Normal Condition Overlay Banner */}
        {currentEvent.is_normal_no_flood && (
          <div className="absolute top-3 left-3 right-3 sm:right-64 z-30 bg-[#0F0F12]/95 border border-[#00E676] rounded-lg p-3 shadow-2xl backdrop-blur-md flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-[#00E676]/20 text-[#00E676] border border-[#00E676]/40">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-white uppercase tracking-wider text-[11px]">
                  NO FLOOD DETECTED IN THE ANALYZED AREA
                </p>
                <p className="text-[11px] text-[#A1A1AA]">
                  Ram Munshi Bagh gauge at 9.8 ft (safe baseline; danger mark 18.0 ft)
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-[#00E676]/20 border border-[#00E676] text-[#00E676] font-mono-code font-bold text-[10px] shrink-0">
              NOMINAL
            </span>
          </div>
        )}

        {/* Probe Mode Helper Banner */}
        {probeMode && !showSwipeMode && (
          <div className="absolute top-3 left-3 z-30 bg-[#E10600]/95 text-white px-3 py-1.5 rounded-lg text-[11px] font-medium shadow-lg pointer-events-none">
            Click anywhere on Google Maps satellite imagery to extract coordinates, elevation & nearby structures
          </div>
        )}

        {showSwipeMode && !currentEvent.is_normal_no_flood ? (
          /* 30cm Pre/Post Optical Swipe Mode */
          <div
            className="relative w-full h-full min-h-[500px] overflow-hidden select-none cursor-ew-resize touch-none"
            onPointerDown={e => {
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width > 0) {
                setSwipePercent(
                  Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)))
                );
              }
            }}
            onPointerMove={e => {
              if (e.buttons === 1) {
                const rect = e.currentTarget.getBoundingClientRect();
                if (rect.width > 0) {
                  setSwipePercent(
                    Math.max(
                      0,
                      Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100))
                    )
                  );
                }
              }
            }}
          >
            <img
              src={currentEvent.pre_image_url}
              alt="Pre-disaster 30cm optical satellite frame"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{clipPath: `polygon(${swipePercent}% 0, 100% 0, 100% 100%, ${swipePercent}% 100%)`}}
            >
              <img
                src={currentEvent.post_image_url}
                alt="Post-disaster flooded optical satellite frame"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
            </div>

            <div
              className="absolute top-0 bottom-0 w-0.5 bg-[#E10600] shadow-[0_0_16px_#E10600] z-20 pointer-events-none"
              style={{left: `${swipePercent}%`}}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 bg-[#17171C] border-2 border-[#E10600] rounded-full flex items-center justify-center text-white text-xs font-bold shadow-lg">
                ⇄
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              value={swipePercent}
              onChange={e => setSwipePercent(Number(e.target.value))}
              aria-label="Pre/Post Optical Swipe Comparison"
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
            />

            <div className="absolute top-3 left-3 bg-[#0F0F12]/90 border border-[#26262E] px-2.5 py-1 rounded text-[11px] font-mono-code text-[#F4F4F5] z-10 pointer-events-none">
              PRE-DISASTER OPTICAL {swipePercent}%
            </div>
            <div className="absolute top-3 right-3 bg-[#0F0F12]/90 border border-[#26262E] px-2.5 py-1 rounded text-[11px] font-mono-code text-[#FF1744] z-10 pointer-events-none">
              POST-DISASTER FLOODED {100 - swipePercent}%
            </div>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#0F0F12]/90 border border-[#26262E] px-3 py-1 rounded text-[10px] font-mono-code text-[#A1A1AA] z-10 pointer-events-none">
              Drag slider to compare 30cm pre/post building & river inundation imagery
            </div>
          </div>
        ) : (
          /* Real Interactive Google Maps Satellite Viewport */
          <div className="w-full h-full min-h-[500px] relative">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={{
                lat: currentEvent.center_lat,
                lng: currentEvent.center_lon,
              }}
              defaultZoom={currentEvent.zoom}
              mapTypeId={mapType}
              gestureHandling="greedy"
              streetViewControl={false}
              fullscreenControl={false}
              mapTypeControl={false}
              onClick={handleMapClick}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{width: '100%', height: '100%', minHeight: '500px'}}
            >
              <MapCameraController
                target={cameraTarget}
                tilt={building3DTilt ? 45 : 0}
              />

              {/* Sentinel-1 Flood Water Polygons */}
              {overlays.floodExtent &&
                !currentEvent.is_normal_no_flood &&
                currentEvent.flood_polygons.map((poly, idx) => (
                  <GisPolygon
                    key={`flood-${currentEvent.id}-${idx}`}
                    paths={poly}
                    fillColor="#00B8D4"
                    fillOpacity={0.34}
                    strokeColor="#4DD0E1"
                    strokeWeight={2}
                    zIndex={5}
                  />
                ))}

              {/* NISAR L-band Sub-canopy SAR Polygons */}
              {overlays.nisarLayer &&
                currentEvent.nisar_available &&
                !currentEvent.is_normal_no_flood &&
                currentEvent.nisar_polygons?.map((poly, idx) => (
                  <GisPolygon
                    key={`nisar-${currentEvent.id}-${idx}`}
                    paths={poly}
                    fillColor="#B388FF"
                    fillOpacity={0.22}
                    strokeColor="#B388FF"
                    strokeWeight={2}
                    zIndex={6}
                  />
                ))}

              {/* Copernicus GFM Outline */}
              {overlays.gfmOutline &&
                !currentEvent.is_normal_no_flood &&
                currentEvent.gfm_polygons.map((poly, idx) => (
                  <GisPolygon
                    key={`gfm-${currentEvent.id}-${idx}`}
                    paths={poly}
                    fillColor="#00BFA5"
                    fillOpacity={0.05}
                    strokeColor="#00E676"
                    strokeWeight={2}
                    zIndex={7}
                  />
                ))}

              {/* Priority Severity Zones */}
              {overlays.severityZones &&
                !currentEvent.is_normal_no_flood &&
                zones.map(zone => {
                  const isSelected = selectedZone?.id === zone.id;
                  const stroke = zone.priority === 'P1' ? '#FF1744' : '#FF8F00';
                  return (
                    <GisPolygon
                      key={`zone-${zone.id}`}
                      paths={zone.polygon}
                      fillColor={stroke}
                      fillOpacity={isSelected ? 0.16 : 0.08}
                      strokeColor={stroke}
                      strokeWeight={isSelected ? 3 : 2}
                      zIndex={8}
                      clickable
                      onClick={() => onSelectZone(zone)}
                    />
                  );
                })}

              {/* Critical Lifeline Corridors */}
              {overlays.lifelines &&
                currentEvent.lifeline_corridors.map(corridor => (
                  <GisPolyline
                    key={corridor.id}
                    path={corridor.path}
                    strokeColor={
                      corridor.status === 'SUBMERGED'
                        ? '#FF1744'
                        : corridor.status === 'AT_RISK'
                        ? '#FFB300'
                        : '#00E676'
                    }
                    strokeWeight={4}
                    dashed={corridor.status !== 'CLEAR'}
                    zIndex={15}
                  />
                ))}

              {/* Damage Heatmap Radial Rings */}
              {overlays.damageHeatmap &&
                !currentEvent.is_normal_no_flood &&
                buildings.map(b => (
                  <GisCircle
                    key={`heat-${b.id}`}
                    center={{lat: b.lat, lng: b.lon}}
                    radius={b.damage_class === 'destroyed' ? 85 : b.damage_class === 'major' ? 65 : 40}
                    fillColor={DAMAGE_COLORS[b.damage_class].bg}
                    fillOpacity={b.damage_class === 'no-damage' ? 0.08 : 0.22}
                    strokeColor={DAMAGE_COLORS[b.damage_class].bg}
                    strokeWeight={1}
                    strokeOpacity={0.5}
                    zIndex={9}
                  />
                ))}

              {/* Affected Building Footprints (Actual Polygon Outlines + Markers) */}
              {overlays.buildingFootprints &&
                !currentEvent.is_normal_no_flood &&
                buildings.map(b => {
                  const style = DAMAGE_COLORS[b.damage_class];
                  const isFocused = focusedBuilding?.id === b.id;
                  return (
                    <React.Fragment key={b.id}>
                      <GisPolygon
                        paths={b.footprint_polygon}
                        fillColor={style.bg}
                        fillOpacity={isFocused ? 0.65 : 0.45}
                        strokeColor={isFocused ? '#FFFFFF' : style.bg}
                        strokeWeight={isFocused ? 3 : 2}
                        zIndex={20}
                        clickable
                        onClick={() => {
                          setInfoBuilding(b);
                          onFocusBuilding(b);
                        }}
                      />
                      <BuildingMarker
                        building={b}
                        isFocused={isFocused}
                        onSelect={handleMarkerSelect}
                      />
                    </React.Fragment>
                  );
                })}

              {/* Probed / Searched Location Marker & 150m Area Radius */}
              {probeResult && (
                <>
                  <GisCircle
                    center={{lat: probeResult.lat, lng: probeResult.lng}}
                    radius={150}
                    fillColor="#4DD0E1"
                    fillOpacity={0.14}
                    strokeColor="#4DD0E1"
                    strokeWeight={2}
                    zIndex={25}
                  />
                  <AdvancedMarker position={{lat: probeResult.lat, lng: probeResult.lng}}>
                    <div className="w-7 h-7 rounded-full bg-[#4DD0E1] border-2 border-white flex items-center justify-center shadow-xl">
                      <Crosshair className="w-4 h-4 text-[#070708]" />
                    </div>
                  </AdvancedMarker>
                  {probeResult.nearbyBuildings.map((nb, i) => (
                    <AdvancedMarker
                      key={`nb-${i}`}
                      position={{lat: nb.lat, lng: nb.lng}}
                      title={nb.name}
                    >
                      <div className="px-1.5 py-0.5 rounded bg-[#0F0F12]/90 border border-[#4DD0E1] text-[9px] font-mono-code text-[#4DD0E1] shadow-md whitespace-nowrap">
                        {nb.name}
                      </div>
                    </AdvancedMarker>
                  ))}
                </>
              )}

              {/* Building InfoWindow */}
              {infoBuilding && (
                <InfoWindow
                  anchor={activeMarker || undefined}
                  position={
                    activeMarker
                      ? undefined
                      : {lat: infoBuilding.lat, lng: infoBuilding.lon}
                  }
                  onCloseClick={() => {
                    setInfoBuilding(null);
                    setActiveMarker(null);
                  }}
                >
                  <div className="max-w-[240px] space-y-2 text-xs text-[#F4F4F5]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white font-heading">
                        {infoBuilding.address_label}
                      </span>
                      <span
                        className="px-1.5 py-0.5 rounded text-[9px] font-mono-code font-bold text-black shrink-0"
                        style={{
                          backgroundColor: DAMAGE_COLORS[infoBuilding.damage_class].bg,
                        }}
                      >
                        {DAMAGE_COLORS[infoBuilding.damage_class].label}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono-code text-[#4DD0E1]">
                      {infoBuilding.building_id} · {infoBuilding.footprint_area_m2} m²
                    </p>
                    <p className="text-[11px] text-[#A1A1AA] leading-snug">
                      {infoBuilding.exposure_note}
                    </p>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenBuildingModal(infoBuilding)}
                        className="flex-1 px-2.5 py-1.5 rounded bg-[#E10600] hover:bg-[#FF2A1F] text-white text-[11px] font-semibold cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span>Inspect Structure</span>
                      </button>
                    </div>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>

            {/* Probe Result Floating Card */}
            {probeResult && (
              <div className="absolute top-14 left-3 z-30 w-72 bg-[#0F0F12]/95 border border-[#4DD0E1]/60 rounded-lg p-3 shadow-2xl backdrop-blur-md text-xs space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-white text-xs">{probeResult.label}</p>
                    <p className="text-[10px] font-mono-code text-[#4DD0E1]">
                      {probeResult.lat.toFixed(5)}°N, {probeResult.lng.toFixed(5)}°E
                      {probeResult.elevationMeters !== null
                        ? ` · Elev: ${probeResult.elevationMeters}m`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProbeResult(null)}
                    className="text-[#A1A1AA] hover:text-white text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {probeResult.isLoading ? (
                  <p className="text-[11px] text-[#A1A1AA] font-mono-code">
                    Extracting nearby structures & elevation from Google Maps...
                  </p>
                ) : (
                  <div className="space-y-1">
                    <p className="text-[10px] font-mono-code uppercase text-[#A1A1AA]">
                      Nearby Structures (350m Radius):
                    </p>
                    {probeResult.nearbyBuildings.length === 0 ? (
                      <p className="text-[11px] text-[#71717A]">
                        No named public POIs within 350m; inspect roof geometry directly on satellite.
                      </p>
                    ) : (
                      <ul className="space-y-1 max-h-28 overflow-y-auto">
                        {probeResult.nearbyBuildings.map((nb, i) => (
                          <li
                            key={i}
                            className="text-[11px] text-[#F4F4F5] bg-[#17171C] px-2 py-1 rounded border border-[#26262E] flex items-center justify-between gap-2"
                          >
                            <span className="truncate">{nb.name}</span>
                            <Building2 className="w-3 h-3 text-[#4DD0E1] shrink-0" />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Toggle GIS Overlays Floating Panel (Top-Right) */}
            <div className="absolute top-3 right-3 bg-[#0F0F12]/92 backdrop-blur-md border border-[#26262E] p-2.5 rounded-lg shadow-xl text-xs z-30">
              <p className="font-semibold text-white mb-2 font-display text-[11px] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#E10600]" />
                <span>GIS Overlays</span>
              </p>
              <div className="space-y-1.5 text-[11px]">
                <label className="flex items-center gap-2 cursor-pointer text-[#F4F4F5] hover:text-white">
                  <input
                    type="checkbox"
                    checked={overlays.floodExtent}
                    onChange={e =>
                      setOverlays(o => ({...o, floodExtent: e.target.checked}))
                    }
                    className="accent-[#E10600]"
                  />
                  <span>Sentinel-1 Flood Water</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-[#F4F4F5] hover:text-white">
                  <input
                    type="checkbox"
                    checked={overlays.nisarLayer}
                    disabled={!currentEvent.nisar_available}
                    onChange={e =>
                      setOverlays(o => ({...o, nisarLayer: e.target.checked}))
                    }
                    className="accent-[#E10600] disabled:opacity-40"
                  />
                  <span
                    className={
                      currentEvent.nisar_available ? '' : 'text-[#71717A] line-through'
                    }
                  >
                    NISAR L-band SAR
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-[#F4F4F5] hover:text-white">
                  <input
                    type="checkbox"
                    checked={overlays.gfmOutline}
                    onChange={e =>
                      setOverlays(o => ({...o, gfmOutline: e.target.checked}))
                    }
                    className="accent-[#E10600]"
                  />
                  <span>Copernicus GFM Outline</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-[#F4F4F5] hover:text-white">
                  <input
                    type="checkbox"
                    checked={overlays.buildingFootprints}
                    onChange={e =>
                      setOverlays(o => ({...o, buildingFootprints: e.target.checked}))
                    }
                    className="accent-[#E10600]"
                  />
                  <span>Building Footprints ({buildings.length})</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-[#F4F4F5] hover:text-white">
                  <input
                    type="checkbox"
                    checked={overlays.damageHeatmap}
                    onChange={e =>
                      setOverlays(o => ({...o, damageHeatmap: e.target.checked}))
                    }
                    className="accent-[#E10600]"
                  />
                  <span className="flex items-center gap-1">
                    <Flame className="w-3 h-3 text-[#FF1744]" />
                    Damage Radius
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-[#F4F4F5] hover:text-white">
                  <input
                    type="checkbox"
                    checked={overlays.severityZones}
                    onChange={e =>
                      setOverlays(o => ({...o, severityZones: e.target.checked}))
                    }
                    className="accent-[#E10600]"
                  />
                  <span>Priority Severity Zones</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-[#F4F4F5] hover:text-white">
                  <input
                    type="checkbox"
                    checked={overlays.lifelines}
                    onChange={e =>
                      setOverlays(o => ({...o, lifelines: e.target.checked}))
                    }
                    className="accent-[#E10600]"
                  />
                  <span>Lifeline Corridors</span>
                </label>
              </div>
            </div>

            {/* Collapsible Map Legend (Bottom-Left) */}
            {showLegend ? (
              <div className="absolute bottom-3 left-3 bg-[#0F0F12]/92 backdrop-blur-md border border-[#26262E] rounded-lg shadow-xl text-[10px] font-mono-code z-30 max-w-[280px] overflow-hidden">
                <div className="px-3 py-1.5 bg-[#17171C] border-b border-[#26262E] flex items-center justify-between gap-4">
                  <span className="font-bold text-white uppercase tracking-wider">
                    GIS Layer Legend
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowLegend(false)}
                    className="text-[#A1A1AA] hover:text-white cursor-pointer"
                  >
                    Hide
                  </button>
                </div>
                <div className="p-2.5 space-y-1.5 text-[#A1A1AA]">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-2.5 rounded-xs bg-[#00B8D4]/60 border border-[#4DD0E1]" />
                    <span className="text-[#F4F4F5]">Flood Inundation (Sentinel-1)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-2.5 rounded-xs bg-[#B388FF]/40 border border-[#B388FF]" />
                    <span className="text-[#F4F4F5]">NISAR L-band Sub-Canopy</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#26262E]">
                    <div className="flex items-center gap-1.5 text-[#FF1744]">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#FF1744]" />
                      <span>Destroyed</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#FF8F00]">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#FF8F00]" />
                      <span>Major</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#FFD600]">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#FFD600]" />
                      <span>Minor</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#00E676]">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#00E676]" />
                      <span>No Damage</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowLegend(true)}
                className="absolute bottom-3 left-3 bg-[#0F0F12]/92 hover:bg-[#17171C] border border-[#26262E] text-xs font-mono-code text-[#F4F4F5] px-2.5 py-1.5 rounded-lg shadow-xl flex items-center gap-2 z-30 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-[#E10600]" />
                <span>Map Legend ({activeLayerCount} Active)</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Selected Zone Status Strip */}
      {selectedZone && (
        <div className="bg-[#17171C] border-t border-[#26262E] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span
              className={`px-2 py-0.5 rounded font-mono-code font-bold text-xs ${
                selectedZone.priority === 'P1'
                  ? 'bg-[#FF1744] text-white'
                  : selectedZone.priority === 'NOMINAL'
                  ? 'bg-[#00E676] text-black'
                  : 'bg-[#FF8F00] text-black'
              }`}
            >
              {selectedZone.priority}
            </span>
            <span className="font-semibold text-white">{selectedZone.zone_name}</span>
            <span className="text-[#A1A1AA] hidden sm:inline">·</span>
            <span className="text-[#A1A1AA] font-mono-code hidden sm:inline">
              Severity: <strong className="text-white">{selectedZone.severity_score}</strong>/100
            </span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono-code text-[#A1A1AA]">
            <span>
              Flood Area:{' '}
              <strong className="text-[#00E5FF]">{selectedZone.flood_area_sqkm} km²</strong>
            </span>
            <span>
              Exposed Pop:{' '}
              <strong className="text-white">
                {selectedZone.exposed_population.toLocaleString()}
              </strong>
            </span>
            <span>
              Facilities Hit:{' '}
              <strong className="text-[#FF1744]">
                {selectedZone.critical_facilities.hospitals +
                  selectedZone.critical_facilities.bridges_submerged}
              </strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

interface BuildingMarkerProps {
  building: BuildingDamageItem;
  isFocused: boolean;
  onSelect: (
    b: BuildingDamageItem,
    markerEl: google.maps.marker.AdvancedMarkerElement | null
  ) => void;
}

const BuildingMarker: React.FC<BuildingMarkerProps> = ({
  building,
  isFocused,
  onSelect,
}) => {
  const [markerEl, setMarkerEl] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const style = DAMAGE_COLORS[building.damage_class];

  const glyph =
    building.damage_class === 'destroyed'
      ? '!'
      : building.damage_class === 'major'
      ? 'M'
      : building.damage_class === 'minor'
      ? 'm'
      : '✓';

  return (
    <AdvancedMarker
      ref={setMarkerEl}
      position={{lat: building.lat, lng: building.lon}}
      title={`${building.address_label} (${building.damage_class.toUpperCase()})`}
      onClick={() => onSelect(building, markerEl)}
    >
      <div
        className={`w-6 h-6 rounded-md flex items-center justify-center font-mono-code font-bold text-[11px] text-black shadow-lg border-2 transition-transform cursor-pointer ${
          isFocused ? 'scale-125 ring-2 ring-white' : 'hover:scale-110'
        }`}
        style={{
          backgroundColor: style.bg,
          borderColor: style.border,
        }}
      >
        {glyph}
      </div>
    </AdvancedMarker>
  );
};
