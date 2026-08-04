"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { StaffCollapsibleSection } from "@/components/staff/StaffCollapsibleSection";
import {
  StaffBedTurnPanel,
  StaffDailyClosePanel,
  StaffFaultPanel,
  StaffGuestRequestPanel,
  StaffIncidentPanel,
  StaffLostFoundPanel,
} from "@/components/staff/StaffHouseOpsPanels";
import { StaffHandoverPanel } from "@/components/staff/StaffHandoverPanel";
import { StatusChip } from "@/components/ui/StatusChip";
import type { StaffRole } from "@/lib/staff-roles";
import type {
  BedTurn,
  DailyCloseSnapshot,
  FaultTicket,
  GuestRequest,
  HandoverNote,
  IncidentReport,
  LostFoundItem,
} from "@/lib/types";

export type HouseOpsSectionMeta = {
  id: string;
  title: string;
  metricLabel: string;
  metricValue: string;
  hasOpenWork: boolean;
  chipTone: "warning" | "success" | "neutral" | "accent" | "info";
  chipText: string;
};

/** @deprecated Use HouseOpsSectionMeta — kept for any stray imports. */
export type HouseOpsSectionSpec = HouseOpsSectionMeta & {
  children?: ReactNode;
};

export type HouseOpsBedOption = {
  bedId: string;
  bedLabel: string;
  roomId: string;
  roomName: string;
};

export type HouseOpsPanelData = {
  handoverNotes: HandoverNote[];
  tickets: FaultTicket[];
  turns: BedTurn[];
  beds: HouseOpsBedOption[];
  lostFound: LostFoundItem[];
  requests: GuestRequest[];
  requireApproval: boolean;
  incidents: IncidentReport[];
  closeDraft: Omit<
    DailyCloseSnapshot,
    "id" | "closedAt" | "closedBy" | "note"
  > | null;
  closeSnapshots: DailyCloseSnapshot[];
  todayClosed: boolean;
};

/** Active section id, or empty string when all collapsed. */
type ActiveId = string;

function storageKey(hostelId: string, role: StaffRole): string {
  return `hh.house.active.v2:${hostelId}:${role}`;
}

function defaultActive(sections: HouseOpsSectionMeta[]): ActiveId {
  const firstOpen = sections.find((s) => s.hasOpenWork);
  return firstOpen?.id ?? "";
}

function readStored(
  hostelId: string,
  role: StaffRole,
  sections: HouseOpsSectionMeta[],
): ActiveId {
  const fallback = defaultActive(sections);
  try {
    const raw = window.localStorage.getItem(storageKey(hostelId, role));
    if (raw === null) return fallback;
    if (raw === "") return "";
    if (sections.some((s) => s.id === raw)) return raw;
    return fallback;
  } catch {
    return fallback;
  }
}

function renderActivePanel(
  activeId: ActiveId,
  data: HouseOpsPanelData,
): ReactNode {
  switch (activeId) {
    case "handover":
      return <StaffHandoverPanel notes={data.handoverNotes} />;
    case "faults":
      return <StaffFaultPanel tickets={data.tickets} />;
    case "turns":
      return <StaffBedTurnPanel turns={data.turns} beds={data.beds} />;
    case "lost":
      return <StaffLostFoundPanel items={data.lostFound} />;
    case "requests":
      return (
        <StaffGuestRequestPanel
          requests={data.requests}
          requireApproval={data.requireApproval}
        />
      );
    case "incidents":
      return <StaffIncidentPanel incidents={data.incidents} />;
    case "close":
      return data.closeDraft ? (
        <StaffDailyClosePanel
          draft={data.closeDraft}
          snapshots={data.closeSnapshots}
          todayClosed={data.todayClosed}
        />
      ) : null;
    default:
      return null;
  }
}

export function StaffHouseOpsShell({
  hostelId,
  staffRole,
  sections,
  panelData,
}: {
  hostelId: string;
  staffRole: StaffRole;
  sections: HouseOpsSectionMeta[];
  panelData: HouseOpsPanelData;
}) {
  const [activeId, setActiveId] = useState<ActiveId>("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setActiveId(readStored(hostelId, staffRole, sections));
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- identity only
  }, [hostelId, staffRole]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        storageKey(hostelId, staffRole),
        activeId,
      );
    } catch {
      /* ignore quota */
    }
  }, [activeId, hydrated, hostelId, staffRole]);

  const toggle = useCallback((id: string) => {
    setActiveId((prev) => (prev === id ? "" : id));
  }, []);

  const openSection = useCallback((id: string) => {
    setActiveId(id);
    requestAnimationFrame(() => {
      document
        .getElementById(`house-section-${id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  if (sections.length === 0) return null;

  const activePanel = renderActivePanel(activeId, panelData);

  return (
    <div className="staff-house-ops-shell">
      <nav
        className="staff-desk__metrics staff-house-ops-shell__metrics"
        aria-label="House queues"
      >
        {sections.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`staff-desk__metric-btn${s.hasOpenWork ? " staff-desk__metric--attention" : ""}${activeId === s.id ? " staff-desk__metric-btn--active" : ""}`}
            onClick={() => openSection(s.id)}
            aria-controls={`house-section-${s.id}`}
            aria-expanded={activeId === s.id}
          >
            <span className="staff-kicker">{s.metricLabel}</span>
            <span className="staff-desk__metric-value">{s.metricValue}</span>
          </button>
        ))}
      </nav>

      <div className="staff-house-ops-shell__sections">
        {sections.map((s) => (
          <StaffCollapsibleSection
            key={s.id}
            id={s.id}
            title={s.title}
            open={activeId === s.id}
            onToggle={() => toggle(s.id)}
            chip={<StatusChip tone={s.chipTone}>{s.chipText}</StatusChip>}
          >
            {activeId === s.id ? activePanel : null}
          </StaffCollapsibleSection>
        ))}
      </div>
    </div>
  );
}
