/**
 * What this file does:
 * Renders the grantee dashboard and form actions for applications and expenditure reports.
 * What calls it:
 * `src/app/grantee/page.tsx`.
 * What it calls:
 * Shared presentation components and REST endpoints through `useApiMutation`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Letting the UI decide which opportunities or awards belong to the grantee instead of relying on server-scoped data.
 */

"use client";

import { useState } from "react";

import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import type {
  ApplicationSnapshot,
  AwardSnapshot,
  NotificationRecord,
  OpportunitySnapshot,
} from "@/types/domain";

interface GranteeDashboardProps {
  opportunities: OpportunitySnapshot[];
  applications: ApplicationSnapshot[];
  awards: AwardSnapshot[];
  notifications: NotificationRecord[];
  metrics: {
    openOpportunities: number;
    submittedApplications: number;
    activeAwards: number;
    openReportingPeriods: number;
  };
}

function MetricCard(props: { label: string; value: number; tone: string }) {
  return (
    <div className={`rounded-3xl border p-5 ${props.tone}`}>
      <div className="text-sm font-medium text-slate-600">{props.label}</div>
      <div className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">{props.value}</div>
    </div>
  );
}

function ApplicationCreator({ opportunities }: { opportunities: OpportunitySnapshot[] }) {
  const { error, isPending, run } = useApiMutation();
  const [form, setForm] = useState({
    opportunityId: opportunities[0]?.id ?? "",
    title: "Community Arts Access Expansion",
    projectSummary:
      "Expand after-school arts instruction and weekend family workshops into two additional neighborhoods.",
    amountRequested: "90000",
    staffAmount: "45000",
    contractorAmount: "25000",
    suppliesAmount: "20000",
  });

  return (
    <form
      className="grid gap-3 md:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        await run("/api/grantee/applications", {
          opportunityId: form.opportunityId,
          title: form.title,
          projectSummary: form.projectSummary,
          amountRequested: Number(form.amountRequested),
          budgetLines: [
            { category: "Program staff", amount: Number(form.staffAmount) },
            { category: "Contractors", amount: Number(form.contractorAmount) },
            { category: "Supplies", amount: Number(form.suppliesAmount) },
          ],
        });
      }}
    >
      <label className="block md:col-span-2">
        <span className="mb-2 block text-sm font-medium text-slate-700">Opportunity</span>
        <select
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) =>
            setForm((current) => ({ ...current, opportunityId: event.target.value }))
          }
          value={form.opportunityId}
        >
          {opportunities.map((opportunity) => (
            <option key={opportunity.id} value={opportunity.id}>
              {opportunity.title}
            </option>
          ))}
        </select>
      </label>
      <label className="block md:col-span-2">
        <span className="mb-2 block text-sm font-medium text-slate-700">Application title</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
          value={form.title}
        />
      </label>
      <label className="block md:col-span-2">
        <span className="mb-2 block text-sm font-medium text-slate-700">Project summary</span>
        <textarea
          className="min-h-28 w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) =>
            setForm((current) => ({ ...current, projectSummary: event.target.value }))
          }
          value={form.projectSummary}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Total request</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) =>
            setForm((current) => ({ ...current, amountRequested: event.target.value }))
          }
          type="number"
          value={form.amountRequested}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Program staff</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) => setForm((current) => ({ ...current, staffAmount: event.target.value }))}
          type="number"
          value={form.staffAmount}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Contractors</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) =>
            setForm((current) => ({ ...current, contractorAmount: event.target.value }))
          }
          type="number"
          value={form.contractorAmount}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Supplies</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) =>
            setForm((current) => ({ ...current, suppliesAmount: event.target.value }))
          }
          type="number"
          value={form.suppliesAmount}
        />
      </label>
      {error ? <p className="md:col-span-2 text-sm font-medium text-rose-600">{error}</p> : null}
      <div className="md:col-span-2">
        <button
          className="rounded-full bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:opacity-70"
          disabled={isPending}
          type="submit"
        >
          {isPending ? "Saving..." : "Create draft application"}
        </button>
      </div>
    </form>
  );
}

function ReportCreator({ awards }: { awards: AwardSnapshot[] }) {
  const reportMutation = useApiMutation();
  const reportOptions = awards.flatMap((award) =>
    award.reportingPeriods
      .filter((period) => period.status === "OPEN")
      .map((period) => ({
        periodId: period.id,
        awardTitle: award.title,
        label: `${award.title} - ${period.label}`,
      })),
  );
  const [form, setForm] = useState({
    reportingPeriodId: reportOptions[0]?.periodId ?? "",
    narrative:
      "Spending is tracking to budget and participant attendance exceeded projections for the quarter.",
    totalSpent: "47000",
  });

  if (reportOptions.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        There are no open reporting periods right now. Submit an application or wait for a grantor
        reviewer to open the next one.
      </p>
    );
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        await reportMutation.run(
          `/api/grantee/reporting-periods/${form.reportingPeriodId}/reports`,
          { narrative: form.narrative, totalSpent: Number(form.totalSpent) },
        );
      }}
    >
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Reporting period</span>
        <select
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) =>
            setForm((current) => ({ ...current, reportingPeriodId: event.target.value }))
          }
          value={form.reportingPeriodId}
        >
          {reportOptions.map((option) => (
            <option key={option.periodId} value={option.periodId}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Narrative</span>
        <textarea
          className="min-h-28 w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) => setForm((current) => ({ ...current, narrative: event.target.value }))}
          value={form.narrative}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Total spent</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) =>
            setForm((current) => ({ ...current, totalSpent: event.target.value }))
          }
          type="number"
          value={form.totalSpent}
        />
      </label>
      {reportMutation.error ? (
        <p className="text-sm font-medium text-rose-600">{reportMutation.error}</p>
      ) : null}
      <button
        className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white"
        disabled={reportMutation.isPending}
        type="submit"
      >
        {reportMutation.isPending ? "Submitting..." : "Submit report"}
      </button>
    </form>
  );
}

export function GranteePortal(props: GranteeDashboardProps) {
  const submitMutation = useApiMutation();

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Open opportunities" tone="border-teal-200 bg-teal-50" value={props.metrics.openOpportunities} />
        <MetricCard label="Submitted applications" tone="border-amber-200 bg-amber-50" value={props.metrics.submittedApplications} />
        <MetricCard label="Active awards" tone="border-emerald-200 bg-emerald-50" value={props.metrics.activeAwards} />
        <MetricCard label="Open reporting periods" tone="border-sky-200 bg-sky-50" value={props.metrics.openReportingPeriods} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <SectionCard
          description="Applications are created as drafts first so the submission transition can enforce server-side rules."
          title="Create Application"
        >
          <ApplicationCreator opportunities={props.opportunities} />
        </SectionCard>
        <SectionCard
          description="Reporting templates are attached to periods on each award and submitted through a dedicated workflow."
          title="Submit Expenditure Report"
        >
          <ReportCreator awards={props.awards} />
        </SectionCard>
      </div>

      <SectionCard
        description="Only published opportunities appear here. The grantor still owns publication and close dates."
        title="Published Opportunities"
      >
        <div className="space-y-3">
          {props.opportunities.map((opportunity) => (
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5" key={opportunity.id}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-slate-950">{opportunity.title}</h3>
                    <StatusBadge status={opportunity.status} />
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{opportunity.summary}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {opportunity.program.name} - {formatCurrency(opportunity.fundingFloor)} to{" "}
                    {formatCurrency(opportunity.fundingCeiling)} - closes {formatDate(opportunity.closesAt)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        description="Draft applications remain editable until submission, then they move into the grantor review queue."
        title="My Applications"
      >
        <div className="space-y-3">
          {props.applications.map((application) => (
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5" key={application.id}>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-slate-950">{application.title}</h3>
                    <StatusBadge status={application.status} />
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{application.projectSummary}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {application.opportunity.title} - {formatCurrency(application.amountRequested)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {application.budgetLines.map((line) => (
                      <span
                        className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600"
                        key={line.id}
                      >
                        {line.category}: {formatCurrency(line.amount)}
                      </span>
                    ))}
                  </div>
                </div>
                {application.status === "DRAFT" ? (
                  <button
                    className="rounded-full bg-teal-600 px-4 py-2 text-sm font-semibold text-white"
                    onClick={() =>
                      submitMutation.run(`/api/grantee/applications/${application.id}/submit`, {})
                    }
                    type="button"
                  >
                    Submit
                  </button>
                ) : null}
              </div>
            </div>
          ))}
          {submitMutation.error ? (
            <p className="text-sm font-medium text-rose-600">{submitMutation.error}</p>
          ) : null}
        </div>
      </SectionCard>

      <SectionCard
        description="Awards pull together budgets, documents, compliance requirements, and reporting periods for the grantee team."
        title="Award Workspace"
      >
        <div className="space-y-4">
          {props.awards.map((award) => (
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5" key={award.id}>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-slate-950">{award.title}</h3>
                    <StatusBadge status={award.status} />
                  </div>
                  <p className="mt-2 text-sm text-slate-600">
                    Award amount {formatCurrency(award.awardAmount)} through {formatDate(award.endDate)}
                  </p>
                </div>
              </div>
              <div className="mt-5 grid gap-5 lg:grid-cols-3">
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Budget
                  </h4>
                  <div className="mt-3 space-y-2">
                    {award.budgets.map((budget) => (
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3" key={budget.id}>
                        <div className="font-medium text-slate-900">{budget.category}</div>
                        <div className="text-xs text-slate-500">
                          {formatCurrency(budget.spentAmount)} spent of{" "}
                          {formatCurrency(budget.allocatedAmount)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Reporting periods
                  </h4>
                  <div className="mt-3 space-y-2">
                    {award.reportingPeriods.map((period) => (
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3" key={period.id}>
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="font-medium text-slate-900">{period.label}</div>
                            <div className="text-xs text-slate-500">
                              Due {formatDate(period.dueDate)} - {period.templateName}
                            </div>
                          </div>
                          <StatusBadge status={period.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Compliance and documents
                  </h4>
                  <div className="mt-3 space-y-2">
                    {award.complianceRequirements.map((item) => (
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3" key={item.id}>
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="font-medium text-slate-900">{item.title}</div>
                            <div className="text-xs text-slate-500">
                              Due {formatDate(item.dueDate)}
                            </div>
                          </div>
                          <StatusBadge status={item.status} />
                        </div>
                      </div>
                    ))}
                    {award.documents.map((document) => (
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3" key={document.id}>
                        <div className="font-medium text-slate-900">{document.title}</div>
                        <div className="text-xs text-slate-500">{document.category}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        description="Notifications are written by operational workflows like reminder jobs."
        title="Inbox"
      >
        <div className="space-y-3">
          {props.notifications.length === 0 ? (
            <p className="text-sm text-slate-600">No notifications yet.</p>
          ) : null}
          {props.notifications.map((notification) => (
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5" key={notification.id}>
              <div className="font-semibold text-slate-900">{notification.title}</div>
              <div className="mt-2 text-sm text-slate-600">{notification.message}</div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
