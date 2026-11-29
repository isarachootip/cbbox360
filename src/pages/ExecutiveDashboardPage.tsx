import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { useExecutiveDashboard } from '../hooks/useExecutiveDashboard';
import { DashboardFilterBar } from '../components/dashboard/DashboardFilterBar';
import { OverviewTab } from '../components/dashboard/OverviewTab';
import { SalesRevenueTab } from '../components/dashboard/SalesRevenueTab';
import { ServiceOmnichannelTab } from '../components/dashboard/ServiceOmnichannelTab';
import { CustomerCreditTab } from '../components/dashboard/CustomerCreditTab';
import { CreditDecisionModal } from '../components/dashboard/CreditDecisionModal';

export const ExecutiveDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    snapshot,
    timeRange,
    setTimeRange,
    activeTab,
    setActiveTab,
    creditEntitled,
    tenantName,
    pendingDecision,
    openCreditDecision,
    closeCreditDecision,
    confirmCreditDecision,
  } = useExecutiveDashboard();

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-bg-app">
      <PageHeader
        title="Executive Dashboard"
        subtitle={`ศูนย์ภาพรวมผู้บริหาร · ${tenantName}`}
        actionButton={
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Live Tenant Data
          </span>
        }
      />

      <main className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-5">
          <DashboardFilterBar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            timeRange={timeRange}
            onTimeRangeChange={setTimeRange}
            creditEntitled={creditEntitled}
            alertCount={snapshot.alerts.length}
          />

          {activeTab === 'overview' && (
            <OverviewTab
              snapshot={snapshot}
              onNavigate={(route) => navigate(route)}
              onOpenCreditDecision={openCreditDecision}
            />
          )}

          {activeTab === 'sales' && (
            <SalesRevenueTab
              sales={snapshot.sales}
              onNavigate={(route) => navigate(route)}
            />
          )}

          {activeTab === 'service' && (
            <ServiceOmnichannelTab
              service={snapshot.service}
              onNavigate={(route) => navigate(route)}
            />
          )}

          {activeTab === 'customer_credit' && (
            <CustomerCreditTab
              metrics={snapshot.customerCredit}
              onNavigate={(route) => navigate(route)}
              onOpenCreditDecision={openCreditDecision}
            />
          )}
        </div>
      </main>

      <CreditDecisionModal
        decisionState={pendingDecision}
        onClose={closeCreditDecision}
        onConfirm={confirmCreditDecision}
      />
    </div>
  );
};
