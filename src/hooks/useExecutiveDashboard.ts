import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CreditLimitRequest, DsrRequest } from '../types';
import type {
  DashboardTabId,
  DashboardTimeRange,
  ExecutiveDashboardSnapshot,
} from '../types/dashboard';
import { useCustomer } from '../context/CustomerContext';
import { useTelephony } from '../context/TelephonyContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAuditLog } from '../context/AuditLogContext';
import { useMenu } from '../context/MenuContext';
import { useTenantRuntime } from '../../core/client/providers/TenantRuntimeContext';
import { isServerAuth } from '../config/authMode';
import { consentApi } from '../services/consentApi';
import { mockDsrRequests } from '../data/consent';
import { loadStoredDsrRequests } from '../domain/consent/consentStorage';
import { computeSalesMetrics } from '../domain/dashboard/salesMetrics';
import { computeServiceMetrics } from '../domain/dashboard/serviceMetrics';
import { computeCustomerCreditMetrics } from '../domain/dashboard/customerCreditMetrics';
import {
  buildExecutiveAlerts,
  buildExecutiveTrendSeries,
} from '../domain/dashboard/executiveAlertsAndTrends';

export interface CreditDecisionState {
  request: CreditLimitRequest;
  decision: 'approve' | 'reject';
}

const getBrowserStorage = (): Storage | null =>
  typeof window !== 'undefined' ? window.localStorage : null;

export const useExecutiveDashboard = () => {
  const {
    customers,
    deals,
    tickets,
    conversations,
    creditAccounts,
    creditRequests,
    approveCreditLimit,
    rejectCreditLimit,
  } = useCustomer();
  const { callLogs } = useTelephony();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const { logAction } = useAuditLog();
  const { getMenusByRole } = useMenu();
  const { tenantId, isEntitled, branding } = useTenantRuntime();

  const [timeRange, setTimeRange] = useState<DashboardTimeRange>('30d');
  const [activeTab, setActiveTab] = useState<DashboardTabId>('overview');
  const [pendingDecision, setPendingDecision] = useState<CreditDecisionState | null>(null);
  const [dsrRequests, setDsrRequests] = useState<DsrRequest[]>(() =>
    tenantId === 'default' ? loadStoredDsrRequests(getBrowserStorage(), mockDsrRequests) : []
  );

  useEffect(() => {
    if (tenantId === 'default') {
      setDsrRequests(loadStoredDsrRequests(getBrowserStorage(), mockDsrRequests));
    } else {
      setDsrRequests([]);
    }

    if (!isServerAuth || !currentUser?.id) return;
    let cancelled = false;

    consentApi
      .getOverview()
      .then((res) => {
        if (cancelled || res.status !== 'ok') return;
        setDsrRequests(res.dsrRequests);
      })
      .catch(() => {
        // Graceful fallback when consent API is unavailable
      });

    return () => {
      cancelled = true;
    };
  }, [tenantId, currentUser?.id]);

  const creditEntitled = useMemo(() => {
    if (!isEntitled('module:credit-sales')) return false;
    if (tenantId === 'default') {
      return getMenusByRole('sysadmin').some((m) => m.id === 'menu-credit');
    }
    return true;
  }, [isEntitled, tenantId, getMenusByRole]);

  const snapshot: ExecutiveDashboardSnapshot = useMemo(() => {
    const sales = computeSalesMetrics(deals);
    const service = computeServiceMetrics(tickets, conversations, callLogs);
    const customerCredit = computeCustomerCreditMetrics({
      customers,
      creditAccounts,
      creditRequests,
      dsrRequests,
      creditEntitled,
    });
    const alerts = buildExecutiveAlerts({ sales, service, customerCredit });
    const trends = buildExecutiveTrendSeries({ timeRange, sales, service });

    return { timeRange, sales, service, customerCredit, alerts, trends };
  }, [
    timeRange,
    deals,
    tickets,
    conversations,
    callLogs,
    customers,
    creditAccounts,
    creditRequests,
    dsrRequests,
    creditEntitled,
  ]);

  const openCreditDecision = useCallback(
    (requestId: string, decision: 'approve' | 'reject') => {
      const target = creditRequests.find((r) => r.id === requestId && r.status === 'pending');
      if (!target) return;
      setPendingDecision({ request: target, decision });
    },
    [creditRequests]
  );

  const closeCreditDecision = useCallback(() => setPendingDecision(null), []);

  const confirmCreditDecision = useCallback(() => {
    if (!pendingDecision) return;
    const { request, decision } = pendingDecision;
    const actorId = currentUser?.username ?? 'admin';
    const actorRole = currentUser?.role ?? 'admin';

    if (decision === 'approve') {
      approveCreditLimit(request.id);
      void logAction({
        userId: actorId,
        userRole: actorRole,
        action: `อนุมัติคำขอเพิ่มวงเงินสินเชื่อ (${request.id}) จาก Executive Dashboard`,
        category: 'data',
        resource: `CreditRequest/${request.id} (${request.customerName})`,
        details: `฿${request.currentLimit.toLocaleString('th-TH')} -> ฿${request.requestedLimit.toLocaleString('th-TH')}`,
      });
      showToast(
        `อนุมัติวงเงินใหม่ ฿${request.requestedLimit.toLocaleString('th-TH')} ให้ "${request.customerName}" แล้ว`,
        'success'
      );
    } else {
      rejectCreditLimit(request.id);
      void logAction({
        userId: actorId,
        userRole: actorRole,
        action: `ปฏิเสธคำขอเพิ่มวงเงินสินเชื่อ (${request.id}) จาก Executive Dashboard`,
        category: 'data',
        resource: `CreditRequest/${request.id} (${request.customerName})`,
      });
      showToast(`ปฏิเสธคำขอเพิ่มวงเงินของ "${request.customerName}" แล้ว`, 'info');
    }
    setPendingDecision(null);
  }, [pendingDecision, currentUser, approveCreditLimit, rejectCreditLimit, logAction, showToast]);

  return {
    snapshot,
    timeRange,
    setTimeRange,
    activeTab,
    setActiveTab,
    creditEntitled,
    tenantName: branding.appName,
    pendingDecision,
    openCreditDecision,
    closeCreditDecision,
    confirmCreditDecision,
  };
};
