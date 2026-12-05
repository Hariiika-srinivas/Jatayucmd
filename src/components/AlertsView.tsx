import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  FileText,
  Radio,
  Send,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {PRIORITY_ZONES} from '../data/disasterData';
import {AlertDispatchItem, DisasterEvent} from '../types';

interface AlertsViewProps {
  currentEvent: DisasterEvent;
  sharedAlerts: AlertDispatchItem[];
  onDispatchAlert: (alert: AlertDispatchItem) => void;
  onAcknowledgeAlert: (id: string) => void;
  onOpenReport: () => void;
  isSirenMuted: boolean;
  onToggleMute: () => void;
}

const AGENCY_PRESETS = [
  'National Disaster Response Force (NDRF)',
  'State Disaster Response Force (SDRF) / EOC',
  'District Emergency Operations Center (DEOC)',
  'Municipal Search, Rescue & Fire Brigade',
];

function playDispatchTone() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext: typeof AudioContext})
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
  } catch {
    // Ignore audio context restrictions if blocked by browser autoplay policy
  }
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  currentEvent,
  sharedAlerts,
  onDispatchAlert,
  onAcknowledgeAlert,
  onOpenReport,
  isSirenMuted,
  onToggleMute,
}) => {
  const zones = useMemo(
    () => PRIORITY_ZONES[currentEvent.id] || [],
    [currentEvent.id]
  );

  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    zones[0]?.id || ''
  );
  const [targetAgency, setTargetAgency] = useState<string>(AGENCY_PRESETS[0]);
  const [channel, setChannel] =
    useState<AlertDispatchItem['channel']>('EOC_RADIO');
  const [summaryText, setSummaryText] = useState<string>('');
  const [dispatchSuccessMsg, setDispatchSuccessMsg] = useState<string | null>(
    null
  );

  useEffect(() => {
    const defaultZone = zones[0];
    setSelectedZoneId(defaultZone?.id || '');
    setSummaryText(
      defaultZone
        ? `${defaultZone.primary_threat} Immediate field triage & perimeter control requested.`
        : ''
    );
  }, [currentEvent.id, zones]);

  const selectedZone = useMemo(
    () => zones.find(z => z.id === selectedZoneId) || zones[0] || null,
    [zones, selectedZoneId]
  );

  const handleZoneChange = (zoneId: string) => {
    setSelectedZoneId(zoneId);
    const z = zones.find(item => item.id === zoneId);
    if (z) {
      setSummaryText(
        `${z.primary_threat} Immediate field triage & perimeter control requested.`
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedZone || !summaryText.trim()) return;

    const nowUtc = new Date()
      .toISOString()
      .replace('T', ' ')
      .slice(0, 19)
      .concat(' UTC');

    const newAlert: AlertDispatchItem = {
      id: `ALT-${new Date().getUTCFullYear()}-${String(
        sharedAlerts.length + 1
      ).padStart(3, '0')}`,
      timestamp: nowUtc,
      zone_id: selectedZone.id,
      zone_name: selectedZone.zone_name,
      priority: selectedZone.priority,
      severity_score: selectedZone.severity_score,
      channel,
      status: 'DISPATCHED',
      summary: summaryText.trim(),
      target_agency: targetAgency.trim() || AGENCY_PRESETS[0],
    };

    onDispatchAlert(newAlert);
    if (!isSirenMuted) {
      playDispatchTone();
    }
    setDispatchSuccessMsg(
      `Dispatched ${newAlert.id} to ${newAlert.target_agency}`
    );
    setTimeout(() => setDispatchSuccessMsg(null), 4000);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Action Header */}
      <div className="bg-[#0F0F12] border border-[#26262E] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-bold text-white font-display tracking-wide flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#E10600]" />
            <span>Emergency Alert Dispatch &amp; Agency Gateway</span>
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Manually dispatch priority zone bulletins to regional response units for{' '}
            <span className="text-white font-medium">{currentEvent.name}</span>.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleMute}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
              isSirenMuted
                ? 'bg-[#17171C] border-[#26262E] text-[#A1A1AA] hover:text-white'
                : 'bg-[#17171C] border-[#FFB300]/50 text-[#FFB300]'
            }`}
          >
            {isSirenMuted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span>{isSirenMuted ? 'Audio Muted' : 'Dispatch Tone Active'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenReport}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#17171C] hover:bg-[#26262E] border border-[#26262E] text-xs font-medium text-white cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#E10600]" />
            <span>Generate Situation Report</span>
          </button>
        </div>
      </div>

      {/* 12-Col Layout: Manual Dispatch Form + Active Alert Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 5-Col: Manual Alert Composer */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-[#0F0F12] border border-[#26262E] rounded-xl p-4 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between border-b border-[#26262E] pb-3">
            <h2 className="text-xs font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
              <Send className="w-3.5 h-3.5 text-[#E10600]" />
              <span>Compose Priority Alert Bulletin</span>
            </h2>
            {selectedZone && (
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono-code font-bold ${
                  selectedZone.priority === 'P1'
                    ? 'bg-[#FF1744] text-white'
                    : selectedZone.priority === 'NOMINAL'
                    ? 'bg-[#00E676] text-black'
                    : 'bg-[#FF8F00] text-black'
                }`}
              >
                {selectedZone.priority} · {selectedZone.severity_score}/100
              </span>
            )}
          </div>

          {/* Zone Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor="alert-zone-select"
              className="block text-[11px] font-mono-code uppercase text-[#A1A1AA]"
            >
              Target Affected Zone
            </label>
            <select
              id="alert-zone-select"
              value={selectedZoneId}
              onChange={e => handleZoneChange(e.target.value)}
              className="w-full bg-[#17171C] border border-[#26262E] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#E10600]"
            >
              {zones.map(z => (
                <option key={z.id} value={z.id}>
                  [{z.priority}] {z.zone_name} ({z.flood_area_sqkm} km²)
                </option>
              ))}
            </select>
          </div>

          {/* Target Agency */}
          <div className="space-y-1.5">
            <label
              htmlFor="alert-agency-input"
              className="block text-[11px] font-mono-code uppercase text-[#A1A1AA]"
            >
              Target Response Agency
            </label>
            <input
              id="alert-agency-input"
              type="text"
              value={targetAgency}
              onChange={e => setTargetAgency(e.target.value)}
              className="w-full bg-[#17171C] border border-[#26262E] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#E10600]"
              placeholder="Enter response agency or EOC unit..."
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {AGENCY_PRESETS.map(preset => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTargetAgency(preset)}
                  className={`px-2 py-0.5 rounded text-[10px] border transition-colors cursor-pointer ${
                    targetAgency === preset
                      ? 'bg-[#E10600]/20 border-[#E10600] text-white'
                      : 'bg-[#17171C] border-[#26262E] text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {preset.split('(')[1]?.replace(')', '') ||
                    preset.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Dispatch Channel */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-mono-code uppercase text-[#A1A1AA]">
              Dispatch Channel
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['EOC_RADIO', 'SMS_GATEWAY', 'DASHBOARD'] as const).map(ch => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannel(ch)}
                  className={`py-2 px-2 rounded-lg border text-[11px] font-mono-code font-semibold transition-colors cursor-pointer ${
                    channel === ch
                      ? 'bg-[#17171C] border-[#4DD0E1] text-[#4DD0E1]'
                      : 'bg-[#17171C]/50 border-[#26262E] text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          {/* Summary Message */}
          <div className="space-y-1.5">
            <label
              htmlFor="alert-summary-text"
              className="block text-[11px] font-mono-code uppercase text-[#A1A1AA]"
            >
              Operational Directive &amp; Impact Brief
            </label>
            <textarea
              id="alert-summary-text"
              rows={4}
              value={summaryText}
              onChange={e => setSummaryText(e.target.value)}
              className="w-full bg-[#17171C] border border-[#26262E] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#E10600] resize-none"
              placeholder="Specify flood breach details, isolated critical facilities, and immediate field orders..."
            />
          </div>

          {dispatchSuccessMsg && (
            <div className="p-2.5 rounded-lg bg-[#00E676]/15 border border-[#00E676]/40 text-[#00E676] text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{dispatchSuccessMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!selectedZone || !summaryText.trim()}
            className="w-full py-2.5 px-4 rounded-lg bg-[#E10600] hover:bg-[#FF2A1F] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg"
          >
            <Bell className="w-4 h-4" />
            <span>Dispatch Priority Alert</span>
          </button>
        </form>

        {/* Right 7-Col: Active Alert Log */}
        <div className="lg:col-span-7 bg-[#0F0F12] border border-[#26262E] rounded-xl overflow-hidden flex flex-col">
          <div className="p-4 bg-[#17171C] border-b border-[#26262E] flex items-center justify-between">
            <h2 className="text-xs font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#E10600]" />
              <span>Active Emergency Dispatch Log ({sharedAlerts.length})</span>
            </h2>
            <span className="text-[11px] font-mono-code text-[#A1A1AA]">
              Manual Operator Dispatches
            </span>
          </div>

          <div className="divide-y divide-[#26262E] max-h-[560px] overflow-y-auto">
            {sharedAlerts.map(item => {
              const isAck = item.status === 'ACKNOWLEDGED';
              return (
                <div
                  key={item.id}
                  className="p-4 hover:bg-[#17171C]/60 transition-colors space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono-code font-bold ${
                          item.priority === 'P1'
                            ? 'bg-[#FF1744] text-white'
                            : item.priority === 'NOMINAL'
                            ? 'bg-[#00E676] text-black'
                            : 'bg-[#FF8F00] text-black'
                        }`}
                      >
                        {item.priority}
                      </span>
                      <span className="text-xs font-mono-code font-bold text-[#4DD0E1]">
                        {item.id}
                      </span>
                      <span className="text-xs font-semibold text-white">
                        {item.zone_name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono-code text-[#A1A1AA]">
                        {item.timestamp}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono-code font-bold ${
                          isAck
                            ? 'bg-[#00E676]/15 text-[#00E676] border border-[#00E676]/40'
                            : 'bg-[#E10600]/15 text-[#FF2A1F] border border-[#E10600]/40'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#F4F4F5] leading-relaxed">
                    {item.summary}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                    <div className="flex items-center gap-3 text-[#A1A1AA] font-mono-code">
                      <span>
                        Agency:{' '}
                        <strong className="text-white font-medium">
                          {item.target_agency}
                        </strong>
                      </span>
                      <span>·</span>
                      <span>
                        Channel:{' '}
                        <strong className="text-[#4DD0E1]">{item.channel}</strong>
                      </span>
                      <span>·</span>
                      <span>
                        Severity:{' '}
                        <strong className="text-white">
                          {item.severity_score}/100
                        </strong>
                      </span>
                    </div>

                    {!isAck && (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeAlert(item.id)}
                        className="px-2.5 py-1 rounded bg-[#17171C] hover:bg-[#26262E] border border-[#26262E] text-[10px] font-mono-code text-[#00E676] cursor-pointer"
                      >
                        Mark Acknowledged
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {sharedAlerts.length === 0 && (
              <div className="p-8 text-center text-xs text-[#A1A1AA] flex flex-col items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#FFB300]" />
                <span>No emergency bulletins dispatched in this session.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
