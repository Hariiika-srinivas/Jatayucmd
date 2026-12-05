import React from 'react';
import {
  Activity,
  CloudRain,
  Droplets,
  Gauge,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import {DisasterEvent, RiskState} from '../types';

interface RiskModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentEvent: DisasterEvent;
  riskState: RiskState;
  onUpdateThreshold: (val: number) => void;
  onToggleMute: () => void;
}

export const RiskModal: React.FC<RiskModalProps> = ({
  isOpen,
  onClose,
  currentEvent,
  riskState,
  onUpdateThreshold,
  onToggleMute,
}) => {
  if (!isOpen) return null;

  const badgeTone =
    riskState.score >= 75
      ? 'bg-[#FF1744] text-white'
      : riskState.score >= 50
      ? 'bg-[#FF8F00] text-black'
      : 'bg-[#00E676] text-black';

  const rainfallPct = Math.min(100, Math.round((riskState.rainfall72hMm / 260) * 100));
  const dischargePct = Math.min(100, Math.round((riskState.riverDischargeM3s / 2400) * 100));

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0F0F12] border border-[#26262E] rounded-xl max-w-xl w-full overflow-hidden shadow-2xl">
        <div className="p-4 bg-[#17171C] border-b border-[#26262E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-[#E10600]" />
            <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider">
              Pre-Disaster Flood Risk Index
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close risk modal"
            className="p-1 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-[#26262E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          {/* Top Score Summary */}
          <div className="bg-[#17171C] border border-[#26262E] rounded-xl p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-mono-code uppercase text-[#A1A1AA]">
                Active Basin Assessment
              </p>
              <p className="font-semibold text-white text-sm mt-0.5">
                {currentEvent.location_name}
              </p>
              <p className="text-[11px] text-[#A1A1AA] mt-1">
                Formula: 35% 72h Rainfall + 25% Topsoil Moisture + 25% River Discharge + 15% Exposure
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-3xl font-bold font-mono-code text-white">
                {riskState.score}%
              </p>
              <span
                className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-mono-code font-bold ${badgeTone}`}
              >
                {riskState.level}
              </span>
            </div>
          </div>

          {/* Component Indicators */}
          <div className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-[#F4F4F5]">
                  <CloudRain className="w-3.5 h-3.5 text-[#00E5FF]" />
                  <span>72h Catchment Rainfall (35% weight)</span>
                </span>
                <span className="font-mono-code text-white font-semibold">
                  {riskState.rainfall72hMm} mm
                </span>
              </div>
              <div className="h-2 bg-[#17171C] rounded-full overflow-hidden border border-[#26262E]">
                <div
                  className="h-full bg-[#00E5FF] transition-all"
                  style={{width: `${rainfallPct}%`}}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-[#F4F4F5]">
                  <Droplets className="w-3.5 h-3.5 text-[#4DD0E1]" />
                  <span>Topsoil Saturation Index (25% weight)</span>
                </span>
                <span className="font-mono-code text-white font-semibold">
                  {riskState.soilMoisture}%
                </span>
              </div>
              <div className="h-2 bg-[#17171C] rounded-full overflow-hidden border border-[#26262E]">
                <div
                  className="h-full bg-[#4DD0E1] transition-all"
                  style={{width: `${riskState.soilMoisture}%`}}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 text-[#F4F4F5]">
                  <Waves className="w-3.5 h-3.5 text-[#FF8F00]" />
                  <span>River Channel Discharge (25% weight)</span>
                </span>
                <span className="font-mono-code text-white font-semibold">
                  {riskState.riverDischargeM3s.toLocaleString()} m³/s
                </span>
              </div>
              <div className="h-2 bg-[#17171C] rounded-full overflow-hidden border border-[#26262E]">
                <div
                  className="h-full bg-[#FF8F00] transition-all"
                  style={{width: `${dischargePct}%`}}
                />
              </div>
            </div>
          </div>

          {/* Alert Threshold & Audio Control */}
          <div className="bg-[#17171C] border border-[#26262E] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-medium text-white">
                <Activity className="w-3.5 h-3.5 text-[#E10600]" />
                <span>Operator Alert Threshold</span>
              </span>
              <span className="font-mono-code font-bold text-[#FFB300]">
                {riskState.threshold}%
              </span>
            </div>

            <input
              type="range"
              min={40}
              max={95}
              step={5}
              value={riskState.threshold}
              onChange={e => onUpdateThreshold(Number(e.target.value))}
              className="w-full accent-[#E10600] cursor-pointer"
              aria-label="Operator alert threshold percentage"
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[#A1A1AA]">
                {riskState.score >= riskState.threshold
                  ? 'Current basin risk exceeds configured threshold.'
                  : 'Basin risk below configured alert threshold.'}
              </span>
              <button
                type="button"
                onClick={onToggleMute}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F0F12] border border-[#26262E] text-[11px] text-[#F4F4F5] hover:border-[#3A3A46] cursor-pointer"
              >
                {riskState.isMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#A1A1AA]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#FFB300]" />
                )}
                <span>{riskState.isMuted ? 'Tone Muted' : 'Tone Enabled'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-3 bg-[#17171C] border-t border-[#26262E] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#26262E] hover:bg-[#383842] text-white text-xs font-medium cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
