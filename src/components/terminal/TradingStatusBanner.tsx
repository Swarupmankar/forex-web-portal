"use client";
import { LockKeyhole, TriangleAlert } from "lucide-react";
import { useExecutionPolicy } from "@/hooks/useExecutionPolicy";
import { restrictionBanner } from "@/lib/accountPermissions";
import { useTradingStatus } from "@/store/useTradingStatus";
import { useUIStore } from "@/store/useUIStore";

// Tells connected traders when execution is limited by the server (close-only, halted, unknown),
// and marks non-production deployments so nobody mistakes staging for the live terminal.
// A limit from the login or account itself (read-only, copy, trading off) gets its own banner;
// it takes the place of the server message, since nothing can be traded either way.
export function TradingStatusBanner() {
  const policy = useExecutionPolicy();
  const authenticated = useUIStore((s) => s.isAuthenticated);
  const status = useTradingStatus((s) => s.status);
  const halted = status?.haltedSymbols ?? [];
  // Accounts with permissions are shown like connected accounts, even on the simulated engine (demo).
  const connected = (!policy.practice && authenticated) || !!policy.access;
  const limited = connected && policy.mode !== "enabled" && policy.reason;
  if (policy.restriction) return (
    <div className={`account-access-banner is-${policy.restriction}`} role="status">
      <LockKeyhole aria-hidden="true" />
      <span>{restrictionBanner(policy.restriction, policy.access)}</span>
    </div>
  );
  return (
    <>
      {(limited || (connected && halted.length > 0)) && (
        <div className={`trading-status-banner ${policy.mode === "close-only" ? "is-close-only" : ""}`} role="status">
          <TriangleAlert />
          <span>{limited ? policy.reason : `Trading paused for ${halted.join(", ")}. Other instruments are available.`}</span>
        </div>
      )}
    </>
  );
}
