import React from 'react';
import {FileText, Radar} from 'lucide-react';
import {AppTab, DisasterEvent, RiskState} from '../types';
import {DISASTER_EVENTS} from '../data/disasterData';

interface HeaderProps {
  currentEvent: DisasterEvent;
  onSelectEvent: (ev: DisasterEvent) => void;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenReport: () => void;
  predictiveRisk: RiskState;
  onOpenRiskModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentEvent,
  onSelectEvent,
  activeTab,
  onSelectTab,
  onOpenReport,
  predictiveRisk,
  onOpenRiskModal,
}) => {
  const tabs: {id: AppTab; label: string}[] = [
    {id: 'mission_control', label: 'Mission Control'},
    {id: 'findings', label: 'Findings'},
    {id: 'alerts', label: 'Alerts'},
  ];

  const riskTone =
    predictiveRisk.score >= 70
      ? 'bg-[#7A0A0A]/60 border-[#FF2A1F] text-[#FF2A1F]'
      : predictiveRisk.score >= 50
      ? 'bg-[#17171C] border-[#FFB300] text-[#FFB300]'
      : 'bg-[#17171C] border-[#00E676] text-[#00E676]';

  return (
    <header className="sticky top-0 z-50 bg-[#0F0F12] border-b border-[#26262E] px-4 lg:px-6 py-2.5">
      <div className="flex items-center justify-between gap-6">
        {/* Brand Zone */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-[#17171C] border border-[#26262E] flex items-center justify-center">
            <Radar className="w-5 h-5 text-[#E10600]" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-wider text-white font-display whitespace-nowrap block leading-none">
              JATAYU
            </span>
            <p className="text-[11px] text-[#A1A1AA] hidden sm:block mt-0.5 whitespace-nowrap">
              See the Disaster. Prioritize the Risk. Save Lives.
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-2">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 relative rounded-md cursor-pointer ${
                  isActive
                    ? 'text-white bg-[#17171C] border border-[#26262E]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-[#17171C]/50'
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#E10600]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <select
            aria-label="Select Disaster Event"
            value={currentEvent.id}
            onChange={e => {
              const found = DISASTER_EVENTS.find(ev => ev.id === e.target.value);
              if (found) onSelectEvent(found);
            }}
            className="bg-[#17171C] border border-[#26262E] text-[#F4F4F5] text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#E10600] font-medium cursor-pointer max-w-[190px] sm:max-w-[250px] truncate"
          >
            {DISASTER_EVENTS.map(ev => (
              <option key={ev.id} value={ev.id}>
                {ev.headline_event ? '★ ' : ''}
                {ev.name} ({ev.country})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenRiskModal}
            title="Inspect Pre-Disaster Flood Risk Index"
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold font-mono-code transition-colors cursor-pointer whitespace-nowrap shrink-0 ${riskTone}`}
          >
            <span>Risk: {predictiveRisk.score}%</span>
          </button>

          <button
            type="button"
            onClick={onOpenReport}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#E10600] hover:bg-[#FF2A1F] transition-colors shadow-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Situation Report</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex md:hidden items-center gap-1.5 mt-2.5 pt-2 border-t border-[#26262E] overflow-x-auto">
        {tabs.map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`px-3 py-1 text-[11px] font-medium whitespace-nowrap rounded cursor-pointer ${
                isActive
                  ? 'bg-[#17171C] text-white border border-[#26262E]'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
