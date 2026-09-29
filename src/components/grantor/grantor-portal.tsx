/**
 * What this file does:
 * Renders the grantor dashboard and thin client-side action forms for opportunities, reviews, awards, and reminders.
 * What calls it:
 * `src/app/grantor/page.tsx`.
 * What it calls:
 * Shared dashboard components plus REST endpoints through `useApiMutation`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Moving review and award rules into component event handlers instead of keeping those decisions in the service layer.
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
  GrantProgramRecord,
  NotificationRecord,
  OpportunitySnapshot,
} from "@/types/domain";

interface GrantorDashboardProps {
  programs: GrantProgramRecord[];
  opportunities: OpportunitySnapshot[];
  applications: ApplicationSnapshot[];
  awards: AwardSnapshot[];
  notifications: NotificationRecord[];
  metrics: {
    draftOpportunities: number;
    submittedApplications: number;
    activeAwards: number;
    pendingReports: number;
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

function OpportunityCreator({ programs }: { programs: GrantProgramRecord[] }) {
  const { error, isPending, run } = useApiMutation();
  const [form, setForm] = useState({
    programId: programs[0]?.id ?? "",
    title: "",
    summary: "",
    opensAt: "2026-08-01",
    closesAt: "2026-09-15",
    fundingFloor: "25000",
    fundingCeiling: "100000",
    reportingTemplateName: "Quarterly Expense + Narrative",
  });

  return (
    <form
      className="grid gap-3 md:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        await run("/api/grantor/opportunities", form);
      }}
    >
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Program</span>
        <select
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) => setForm((current) => ({ ...current, programId: event.target.value }))}
          value={form.programId}
        >
          {programs.map((program) => (
            <option key={program.id} value={program.id}>
              {program.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Title</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
          value={form.title}
        />
      </label>
      <label className="block md:col-span-2">
        <span className="mb-2 block text-sm font-medium text-slate-700">Summary</span>
        <textarea
          className="min-h-28 w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) => setForm((current) => ({ ...current, summary: event.target.value }))}
          value={form.summary}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Open date</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) => setForm((current) => ({ ...current, opensAt: event.target.value }))}
          type="date"
          value={form.opensAt}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Close date</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) => setForm((current) => ({ ...current, closesAt: event.target.value }))}
          type="date"
          value={form.closesAt}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Funding floor</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) =>
            setForm((current) => ({ ...current, fundingFloor: event.target.value }))
          }
          type="number"
          value={form.fundingFloor}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Funding ceiling</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) =>
            setForm((current) => ({ ...current, fundingCeiling: event.target.value }))
          }
          type="number"
          value={form.fundingCeiling}
        />
      </label>
      <label className="block md:col-span-2">
        <span className="mb-2 block text-sm font-medium text-slate-700">Reporting template</span>
        <input
          className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm"
          onChange={(event) =>
            setForm((current) => ({ ...current, reportingTemplateName: event.target.value }))
          }
          value={form.reportingTemplateName}
        />
      </label>
      {error ? <p className="md:col-span-2 text-sm font-medium text-rose-600">{error}</p> : null}
      <div className="md:col-span-2">
        <button
          className="rounded-full bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-400 disabled:opacity-70"
          disabled={isPending}
          type="submit"
        >
          {isPending ? "Creating..." : "Create draft opportunity"}
        </button>
      </div>
    </form>
  );
}

function AwardPanel({ award }: { award: AwardSnapshot }) {
  const budgetMutation = useApiMutation();
  const subawardMutation = useApiMutation();
  const reportMutation = useApiMutation();
  const closeoutMutation = useApiMutation();
  const [subawardForm, setSubawardForm] = useState({ partnerName: "", amount: "10000" });
  const [budgets, setBudgets] = useState(
    award.budgets.map((budget) => ({
      category: budget.category,
      allocatedAmount: String(budget.allocatedAmount),
      spentAmount: String(budget.spentAmount),
    })),
  );

  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-semibold text-slate-950">{award.title}</h3>
            <StatusBadge status={award.status} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Award amount {formatCurrency(award.awardAmount)} through {formatDate(award.endDate)}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            onClick={() =>
              closeoutMutation.run(`/api/grantor/awards/${award.id}/closeout`, { action: "START" })
            }
            type="button"
          >
            Start closeout
          </button>
          <button
            className="rounded-full bg-slate-950 px-4 py-2 text-sm font-medium text-white"
            onClick={() =>
              closeoutMutation.run(`/api/grantor/awards/${award.id}/closeout`, {
                action: "COMPLETE",
              })
            }
            type="button"
          >
            Complete closeout
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
            Budget allocations
          </h4>
          <div className="mt-3 space-y-3">
            {budgets.map((budget, index) => (
              <div className="grid gap-2 md:grid-cols-3" key={`${award.id}-${budget.category}`}>
                <input
                  className="rounded-2xl border border-slate-300 px-3 py-2 text-sm"
                  onChange={(event) =>
                    setBudgets((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, category: event.target.value } : item,
                      ),
                    )
                  }
                  value={budget.category}
                />
                <input
                  className="rounded-2xl border border-slate-300 px-3 py-2 text-sm"
                  onChange={(event) =>
                    setBudgets((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, allocatedAmount: event.target.value }
                          : item,
                      ),
                    )
                  }
                  type="number"
                  value={budget.allocatedAmount}
                />
                <input
                  className="rounded-2xl border border-slate-300 px-3 py-2 text-sm"
                  onChange={(event) =>
                    setBudgets((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, spentAmount: event.target.value } : item,
                      ),
                    )
                  }
                  type="number"
                  value={budget.spentAmount}
                />
              </div>
            ))}
            {budgetMutation.error ? (
              <p className="text-sm font-medium text-rose-600">{budgetMutation.error}</p>
            ) : null}
            <button
              className="rounded-full bg-orange-500 px-4 py-2 text-sm font-semibold text-white"
              onClick={() =>
                budgetMutation.run(`/api/grantor/awards/${award.id}/budget`, {
                  allocations: budgets.map((budget) => ({
                    category: budget.category,
                    allocatedAmount: Number(budget.allocatedAmount),
                    spentAmount: Number(budget.spentAmount),
                  })),
                })
              }
              type="button"
            >
              Save budget
            </button>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
            Subawards and reporting
          </h4>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            {award.subawards.map((subaward) => (
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3" key={subaward.id}>
                <div className="flex items-center justify-between">
                  <span className="font-medium">{subaward.partnerName}</span>
                  <span>{formatCurrency(subaward.amount)}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-[1fr_160px_auto]">
            <input
              className="rounded-2xl border border-slate-300 px-3 py-2 text-sm"
              onChange={(event) =>
                setSubawardForm((current) => ({ ...current, partnerName: event.target.value }))
              }
              placeholder="Partner organization"
              value={subawardForm.partnerName}
            />
            <input
              className="rounded-2xl border border-slate-300 px-3 py-2 text-sm"
              onChange={(event) =>
                setSubawardForm((current) => ({ ...current, amount: event.target.value }))
              }
              type="number"
              value={subawardForm.amount}
            />
            <button
              className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              onClick={() =>
                subawardMutation.run(`/api/grantor/awards/${award.id}/subawards`, {
                  partnerName: subawardForm.partnerName,
                  amount: Number(subawardForm.amount),
                })
              }
              type="button"
            >
              Add
            </button>
          </div>
          {subawardMutation.error ? (
            <p className="mt-2 text-sm font-medium text-rose-600">{subawardMutation.error}</p>
          ) : null}

          <div className="mt-5 space-y-2">
            {award.reportingPeriods.map((period) => {
              const relatedReport = award.reports.find(
                (report) => report.reportingPeriodId === period.id,
              );

              return (
                <div
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3"
                  key={period.id}
                >
                  <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <div className="font-medium text-slate-900">{period.label}</div>
                      <div className="text-xs text-slate-500">
                        Due {formatDate(period.dueDate)} - {period.templateName}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={period.status} />
                      {relatedReport && relatedReport.status === "SUBMITTED" ? (
                        <button
                          className="rounded-full bg-slate-950 px-4 py-2 text-xs font-semibold text-white"
                          onClick={() =>
                            reportMutation.run(`/api/grantor/reports/${relatedReport.id}/approve`, {})
                          }
                          type="button"
                        >
                          Approve report
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
            {reportMutation.error ? (
              <p className="text-sm font-medium text-rose-600">{reportMutation.error}</p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
            Compliance requirements
          </h4>
          <div className="mt-3 space-y-2">
            {award.complianceRequirements.map((item) => (
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3" key={item.id}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-slate-900">{item.title}</div>
                    <div className="text-xs text-slate-500">Due {formatDate(item.dueDate)}</div>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
            Documents and closeout tasks
          </h4>
          <div className="mt-3 space-y-2">
            {award.documents.map((document) => (
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3" key={document.id}>
                <div className="font-medium text-slate-900">{document.title}</div>
                <div className="text-xs text-slate-500">{document.category}</div>
              </div>
            ))}
            {award.closeoutTasks.map((task) => (
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3" key={task.id}>
                <div className="flex items-center justify-between gap-3">
                  <div className="font-medium text-slate-900">{task.title}</div>
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    {task.status}
                  </span>
                </div>
              </div>
            ))}
            {closeoutMutation.error ? (
              <p className="text-sm font-medium text-rose-600">{closeoutMutation.error}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function GrantorPortal(props: GrantorDashboardProps) {
  const publishMutation = useApiMutation();
  const decisionMutation = useApiMutation();
  const reminderMutation = useApiMutation();

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Draft opportunities" tone="border-orange-200 bg-orange-50" value={props.metrics.draftOpportunities} />
        <MetricCard label="Submitted applications" tone="border-amber-200 bg-amber-50" value={props.metrics.submittedApplications} />
        <MetricCard label="Active awards" tone="border-emerald-200 bg-emerald-50" value={props.metrics.activeAwards} />
        <MetricCard label="Pending reporting actions" tone="border-sky-200 bg-sky-50" value={props.metrics.pendingReports} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <SectionCard
          description="Create draft opportunities inside an existing funding program."
          title="Opportunity Intake"
        >
          <OpportunityCreator programs={props.programs} />
        </SectionCard>
        <SectionCard
          description="Simulate an internal scheduled task that notifies grantees about open reporting periods."
          title="Operational Jobs"
        >
          <button
            className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white"
            onClick={() => reminderMutation.run("/api/jobs/report-reminders", {})}
            type="button"
          >
            Run report reminder job
          </button>
          {reminderMutation.error ? (
            <p className="mt-3 text-sm font-medium text-rose-600">{reminderMutation.error}</p>
          ) : null}
          <div className="mt-5 space-y-2">
            {props.notifications.slice(0, 5).map((notification) => (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3" key={notification.id}>
                <div className="font-medium text-slate-900">{notification.title}</div>
                <div className="mt-1 text-sm text-slate-600">{notification.message}</div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard
        description="Drafts stay private until published; once published, grantees can create applications against them."
        title="Grant Opportunities"
      >
        <div className="space-y-3">
          {props.opportunities.map((opportunity) => (
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5" key={opportunity.id}>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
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
                {opportunity.status === "DRAFT" ? (
                  <button
                    className="rounded-full bg-orange-500 px-4 py-2 text-sm font-semibold text-white"
                    onClick={() =>
                      publishMutation.run(
                        `/api/grantor/opportunities/${opportunity.id}/publish`,
                        {},
                      )
                    }
                    type="button"
                  >
                    Publish
                  </button>
                ) : null}
              </div>
            </div>
          ))}
          {publishMutation.error ? (
            <p className="text-sm font-medium text-rose-600">{publishMutation.error}</p>
          ) : null}
        </div>
      </SectionCard>

      <SectionCard
        description="Review decisions stay on the server so only authorized grantor roles can transition applications."
        title="Application Review Queue"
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
                    {application.opportunity.title} - request {formatCurrency(application.amountRequested)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {application.documents.map((document) => (
                      <span
                        className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600"
                        key={document.id}
                      >
                        {document.title}
                      </span>
                    ))}
                  </div>
                </div>
                {["SUBMITTED", "UNDER_REVIEW"].includes(application.status) ? (
                  <div className="flex gap-2">
                    <button
                      className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                      onClick={() =>
                        decisionMutation.run(
                          `/api/grantor/applications/${application.id}/decision`,
                          {
                            decision: "AWARD",
                            notes: "Recommended for funding",
                            awardAmount: application.amountRequested,
                          },
                        )
                      }
                      type="button"
                    >
                      Award
                    </button>
                    <button
                      className="rounded-full border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700"
                      onClick={() =>
                        decisionMutation.run(
                          `/api/grantor/applications/${application.id}/decision`,
                          { decision: "REJECT", notes: "Not selected in this cycle" },
                        )
                      }
                      type="button"
                    >
                      Reject
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          ))}
          {decisionMutation.error ? (
            <p className="text-sm font-medium text-rose-600">{decisionMutation.error}</p>
          ) : null}
        </div>
      </SectionCard>

      <SectionCard
        description="Awards bundle budgets, reporting periods, compliance, subawards, and closeout state in one workspace."
        title="Award Management"
      >
        <div className="space-y-4">
          {props.awards.map((award) => (
            <AwardPanel award={award} key={award.id} />
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
