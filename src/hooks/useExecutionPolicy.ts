"use client";
import { useSessionServices } from "@/store/useSessionServices";
import { useEffect } from "react";
import { DEVELOPMENT_FEED, PREVIEW_FEED } from "@/lib/market";
import { usePracticeStore } from "@/store/usePracticeStore";
import { useTradingStatus } from "@/store/useTradingStatus";
import { useUIStore } from "@/store/useUIStore";
import { useAccountAccess } from "@/hooks/useAccountAccess";
import { accountRestriction, restrictionReason, type AccountAccess, type AccountRestriction } from "@/lib/accountPermissions";

export type ExecutionPolicy = {
  practice: boolean;
  // New orders can be sent for this account (symbol-level halts are checked by canPlaceSymbol).
  canPlace: boolean;
  // Positions can be closed, cancelled or have their SL/TP edited (also allowed in close-only).
  canManage: boolean;
  canPlaceSymbol: (symbol: string) => boolean;
  // Why execution is limited, for banners and disabled buttons; undefined when fully available.
  reason?: string;
  mode?: "enabled" | "close-only" | "halted";
  // This login's permissions, when the session carries them (plan §2.2).
  access?: AccountAccess;
  // Set when the account or login itself limits trading (read-only password, copy account,
  // marketing account with trading off), as opposed to the server-wide TRADING_MODE.
  restriction?: AccountRestriction;
  // False for read-only logins: the saved watchlist and price alerts can be viewed, not changed.
  canEditWorkspace: boolean;
};

function serverReason(mode: ExecutionPolicy["mode"], statusError?: string) {
  return statusError ? "Trading status is unavailable. Orders are paused until it's confirmed."
    : !mode ? "Checking trading availability…"
    : mode === "halted" ? "Trading is temporarily unavailable. Your account remains accessible."
    : mode === "close-only" ? "Close-only mode: you can close or reduce positions; new orders are paused."
    : undefined;
}

// Practice never depends on the server. Connected execution needs a trading session, a real feed
// and the runtime status endpoint saying so; if that endpoint can't be read, it fails closed.
// When the login carries permissions, the stricter of them and TRADING_MODE wins.
export function useExecutionPolicy(): ExecutionPolicy {
  const practice = usePracticeStore((s) => s.mode === "practice");
  const authenticated = useUIStore((s) => s.isAuthenticated);
  const status = useTradingStatus((s) => s.status);
  const statusError = useTradingStatus((s) => s.error);
  const binding = useSessionServices(s => s.binding);
  const bindingError = useSessionServices(s => s.error);
  const access = useAccountAccess();
  // A plain practice account; demo accounts with permissions also run on the practice engine.
  if (practice && !access) return { practice, canPlace: true, canManage: true, canPlaceSymbol: () => true, canEditWorkspace: true };
  const mode = statusError ? undefined : status?.mode;
  const restriction = accountRestriction(access);
  const permissions = access?.permissions;
  // Demo accounts use simulated prices and no trading server, but still obey TRADING_MODE.
  const reachable = practice || (authenticated && !!binding && !PREVIEW_FEED && !DEVELOPMENT_FEED);
  const reason = restriction ? restrictionReason(restriction, access)
    : permissions && !permissions.canPlace ? "Trading isn’t available on this account."
    : practice ? serverReason(mode, statusError)
    : !authenticated ? "Connect a trading account to trade."
    : PREVIEW_FEED || DEVELOPMENT_FEED ? "Trading is unavailable on the development price feed."
    : !binding ? bindingError || "Connecting this account’s trading server…"
    : serverReason(mode, statusError);
  const base = reachable && !!mode;
  const canPlace = base && mode === "enabled" && (permissions?.canPlace ?? true);
  // One flag covers change, cancel and close, so it needs both permissions.
  const canManage = base && mode !== "halted" && (permissions ? permissions.canModify && permissions.canClose : true);
  const halted = new Set(status?.haltedSymbols ?? []);
  return {
    practice,
    canPlace,
    canManage,
    canPlaceSymbol: (symbol) => canPlace && !halted.has(symbol),
    reason,
    mode,
    access,
    restriction,
    canEditWorkspace: permissions?.sessionType !== "READ_ONLY",
  };
}

// Mounted once by the page: polls the kill switch every 30 s and when the tab regains focus.
export function useTradingStatusPolling(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const refresh = useTradingStatus.getState().refresh;
    void refresh();
    const timer = setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 30000);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(timer); window.removeEventListener("focus", onFocus); };
  }, [enabled]);
}
