/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useEffect, useMemo, useState} from 'react';
import {APIProvider} from '@vis.gl/react-google-maps';
import {AlertTriangle} from 'lucide-react';
import {DISASTER_EVENTS, INITIAL_ALERTS} from './data/disasterData';
import {
  AlertDispatchItem,
  AppTab,
  BuildingDamageItem,
  DisasterEvent,
  RiskState,
} from './types';
import {Header} from './components/Header';
import {MissionControl} from './components/MissionControl';
import {FindingsView} from './components/FindingsView';
import {AlertsView} from './components/AlertsView';
import {ReportModal} from './components/ReportModal';
import {RiskModal} from './components/RiskModal';

function computeEventRisk(ev: DisasterEvent, threshold: number, isMuted: boolean): RiskState {
  if (ev.is_normal_no_flood) {
    return {
      score: 18,
      level: 'LOW',
      threshold,
      isMuted,
      rainfall72hMm: 22,
      soilMoisture: 34,
      riverDischargeM3s: 310,
    };
  }
  if (ev.id === 'E_HIST_JK_2014') {
    return {
      score: 94,
      level: 'CRITICAL',
      threshold,
      isMuted,
      rainfall72hMm: 248,
      soilMoisture: 92,
      riverDischargeM3s: 2150,
    };
  }
  if (ev.id === 'E3_NEPAL_2024') {
    return {
      score: 86,
      level: 'CRITICAL',
      threshold,
      isMuted,
      rainfall72hMm: 224,
      soilMoisture: 88,
      riverDischargeM3s: 1680,
    };
  }
  if (ev.id === 'E4_ASSAM_2026') {
    return {
      score: 82,
      level: 'CRITICAL',
      threshold,
      isMuted,
      rainfall72hMm: 196,
      soilMoisture: 86,
      riverDischargeM3s: 2280,
    };
  }
  if (ev.id === 'E2_NEPAL_TRISHULI_2026' || ev.id === 'E1_NURISTAN_2026') {
    return {
      score: 79,
      level: 'CRITICAL',
      threshold,
      isMuted,
      rainfall72hMm: 174,
      soilMoisture: 81,
      riverDischargeM3s: 1420,
    };
  }
  // Default J&K active observation
  return {
    score: 78,
    level: 'CRITICAL',
    threshold,
    isMuted,
    rainfall72hMm: 184,
    soilMoisture: 82,
    riverDischargeM3s: 1540,
  };
}

export default function App() {
  const [currentEvent, setCurrentEvent] = useState<DisasterEvent>(
    DISASTER_EVENTS[0]
  );
  const [activeTab, setActiveTab] = useState<AppTab>('mission_control');
  const [selectedBuildingForModal, setSelectedBuildingForModal] =
    useState<BuildingDamageItem | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isRiskModalOpen, setIsRiskModalOpen] = useState(false);
  const [alerts, setAlerts] = useState<AlertDispatchItem[]>(INITIAL_ALERTS);
  const [riskThreshold, setRiskThreshold] = useState<number>(75);
  const [isSirenMuted, setIsSirenMuted] = useState<boolean>(false);
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const riskState = useMemo(
    () => computeEventRisk(currentEvent, riskThreshold, isSirenMuted),
    [currentEvent, riskThreshold, isSirenMuted]
  );

  const handleSelectEvent = (ev: DisasterEvent) => {
    setCurrentEvent(ev);
    setSelectedBuildingForModal(null);
  };

  const handleOpenBuildingFromMap = (b: BuildingDamageItem) => {
    setSelectedBuildingForModal(b);
    setActiveTab('findings');
  };

  const handleDispatchAlert = (newAlert: AlertDispatchItem) => {
    setAlerts(prev => [newAlert, ...prev]);
  };

  const handleAcknowledgeAlert = (id: string) => {
    setAlerts(prev =>
      prev.map(a => (a.id === id ? {...a, status: 'ACKNOWLEDGED'} : a))
    );
  };

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['places', 'marker', 'elevation']}
    >
      <div className="min-h-screen bg-[#070708] text-[#F4F4F5] flex flex-col">
        {/* Mandatory Demo-Key Quota Exceeded Sticky Banner */}
        {quotaExceeded && (
          <div className="sticky top-0 z-[60] bg-[#FFB300] text-[#070708] px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 border-b border-black/20">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit maps developer site for instructions to update your account.{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-bold"
              >
                Update Account Instructions
              </a>
            </span>
          </div>
        )}

        <Header
          currentEvent={currentEvent}
          onSelectEvent={handleSelectEvent}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenReport={() => setIsReportOpen(true)}
          predictiveRisk={riskState}
          onOpenRiskModal={() => setIsRiskModalOpen(true)}
        />

        <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 lg:px-6 pt-4">
          {activeTab === 'mission_control' && (
            <MissionControl
              currentEvent={currentEvent}
              onSelectEvent={handleSelectEvent}
              onSelectBuildingModal={handleOpenBuildingFromMap}
            />
          )}

          {activeTab === 'findings' && (
            <FindingsView
              currentEvent={currentEvent}
              selectedBuildingForModal={selectedBuildingForModal}
              onSelectBuilding={setSelectedBuildingForModal}
              onCloseBuildingModal={() => setSelectedBuildingForModal(null)}
              onJumpToMap={() => {
                setSelectedBuildingForModal(null);
                setActiveTab('mission_control');
              }}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsView
              currentEvent={currentEvent}
              sharedAlerts={alerts}
              onDispatchAlert={handleDispatchAlert}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onOpenReport={() => setIsReportOpen(true)}
              isSirenMuted={isSirenMuted}
              onToggleMute={() => setIsSirenMuted(prev => !prev)}
            />
          )}
        </main>

        <footer className="border-t border-[#26262E] bg-[#0F0F12] px-4 lg:px-6 py-3 text-[11px] text-[#71717A] print:hidden">
          <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              JATAYU Disaster GIS Command Center · High-Resolution Satellite &amp; Structural Assessment
            </span>
            <span className="font-mono-code">
              Imagery &amp; Mapping powered by Google Maps Platform
            </span>
          </div>
        </footer>

        <ReportModal
          isOpen={isReportOpen}
          onClose={() => setIsReportOpen(false)}
          currentEvent={currentEvent}
          sharedAlerts={alerts}
        />

        <RiskModal
          isOpen={isRiskModalOpen}
          onClose={() => setIsRiskModalOpen(false)}
          currentEvent={currentEvent}
          riskState={riskState}
          onUpdateThreshold={setRiskThreshold}
          onToggleMute={() => setIsSirenMuted(prev => !prev)}
        />
      </div>
    </APIProvider>
  );
}
