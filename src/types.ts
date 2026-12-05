export type AppTab = 'mission_control' | 'findings' | 'alerts';

export type HazardType =
  | 'RIVERINE_FLOOD'
  | 'FLASH_FLOOD'
  | 'GLACIAL_OUTBURST_FLOOD'
  | 'NORMAL_SURVEILLANCE';

export type EventCategory =
  | 'LATEST_OBSERVATION'
  | 'NORMAL_CONDITIONS'
  | 'HISTORICAL_REPLAY';

export type DamageClass = 'destroyed' | 'major' | 'minor' | 'no-damage';

export type PriorityLevel = 'P1' | 'P2' | 'P3' | 'NOMINAL';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface DataSourceMeta {
  provider: string;
  primary_sensor: string;
  spatial_resolution: string;
  acquisition_time: string;
  retrieval_time: string;
  coverage_area_sqkm: number;
  limitations: string[];
}

export interface DisasterEvent {
  id: string;
  name: string;
  hazard_type: HazardType;
  country: string;
  location_name: string;
  center_lat: number;
  center_lon: number;
  zoom: number;
  onset_date: string;
  description: string;
  headline_event: boolean;
  event_category: EventCategory;
  observation_badge: string;
  is_normal_no_flood?: boolean;
  nisar_available: boolean;
  nisar_notes?: string;
  vantor_coverage: boolean;
  tier_available: 'TIER_1_AND_2' | 'TIER_1_ONLY';
  pre_image_url: string;
  post_image_url: string;
  data_source_meta: DataSourceMeta;
  flood_polygons: LatLngPoint[][];
  nisar_polygons?: LatLngPoint[][];
  gfm_polygons: LatLngPoint[][];
  lifeline_corridors: {
    id: string;
    name: string;
    status: 'SUBMERGED' | 'AT_RISK' | 'CLEAR';
    path: LatLngPoint[];
  }[];
}

export interface CriticalFacilities {
  hospitals: number;
  schools: number;
  bridges_submerged: number;
  fire_stations: number;
}

export interface PriorityZone {
  id: string;
  zone_name: string;
  event_id: string;
  priority: PriorityLevel;
  severity_score: number;
  extent_score: number;
  population_score: number;
  infrastructure_score: number;
  accessibility_score: number;
  flood_area_sqkm: number;
  exposed_population: number;
  exposed_buildings: number;
  critical_facilities: CriticalFacilities;
  polygon: LatLngPoint[];
  center: LatLngPoint;
  primary_threat: string;
  plain_language_summary: string;
}

export interface BuildingDamageItem {
  id: string;
  zone_id: string;
  event_id: string;
  building_id: string;
  address_label: string;
  lat: number;
  lon: number;
  damage_class: DamageClass;
  confidence: number;
  source: string;
  structure_type: 'Residential' | 'Commercial' | 'Public' | 'Medical' | 'Infrastructure';
  pre_image_url: string;
  post_image_url: string;
  crop_image_url: string;
  detected_features: string[];
  recommended_response: string;
  footprint_area_m2: number;
  isInundated: boolean;
  exposure_note: string;
  footprint_polygon: LatLngPoint[];
}

export interface AlertDispatchItem {
  id: string;
  timestamp: string;
  zone_id: string;
  zone_name: string;
  priority: PriorityLevel;
  severity_score: number;
  channel: 'DASHBOARD' | 'SMS_GATEWAY' | 'EOC_RADIO';
  status: 'DISPATCHED' | 'ACKNOWLEDGED';
  summary: string;
  target_agency: string;
}

export interface MapOverlayToggles {
  floodExtent: boolean;
  nisarLayer: boolean;
  gfmOutline: boolean;
  buildingFootprints: boolean;
  damageHeatmap: boolean;
  severityZones: boolean;
  lifelines: boolean;
}

export interface RiskState {
  score: number;
  level: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  threshold: number;
  isMuted: boolean;
  rainfall72hMm: number;
  soilMoisture: number;
  riverDischargeM3s: number;
}
