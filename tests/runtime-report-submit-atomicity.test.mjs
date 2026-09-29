import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTypeScript } from './helpers/load-typescript.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const state = {
  reports: [{ id: 'existing', reportingPeriodId: 'period-1', awardId: 'award-1', status: 'SUBMITTED' }],
  reportingPeriods: [{ id: 'period-1', awardId: 'award-1', status: 'OPEN' }],
};
const mod = await loadTypeScript('src/repositories/reportingRepository.ts', {
  root, aliasRoot: path.join(root, 'src'),
  stubs: {
    '@/lib/db/store': { readStore: () => state, mutateStore: (fn) => fn(state) },
    '@/lib/utils/ids': { createId: (prefix) => `${prefix}-new` },
    '@/types/domain': { ExpenditureReportRecord: {}, ReportingPeriodRecord: {} },
  },
});

test('missing reporting period rejects without orphan report', () => {
  const before = state.reports.length;
  assert.throws(() => mod.submitReport({ reportingPeriodId: 'missing', awardId: 'award-1', submittedByUserId: 'user-1', narrative: 'n', totalSpent: 10 }), /Reporting period not found/);
  assert.equal(state.reports.length, before);
  assert.equal(state.reports.some((r) => r.reportingPeriodId === 'missing'), false);
});

test('valid submission inserts report and advances period together', () => {
  const result = mod.submitReport({ reportingPeriodId: 'period-1', awardId: 'award-1', submittedByUserId: 'user-1', narrative: 'n', totalSpent: 10 });
  assert.equal(result.id, 'report-new');
  assert.equal(state.reports[0].id, 'report-new');
  assert.equal(state.reports[0].status, 'SUBMITTED');
  assert.equal(state.reportingPeriods[0].status, 'SUBMITTED');
});

test('orphan approval rejects before changing report status, approver or timestamp',()=>{
 const orphan={id:'orphan',reportingPeriodId:'missing',awardId:'award-1',status:'SUBMITTED',approvedAt:null,approvedByUserId:null};state.reports.push(orphan);
 const before=JSON.stringify(state);assert.throws(()=>mod.approveReport('orphan','reviewer'),e=>e.statusCode===404&&e.code==='NOT_FOUND');assert.equal(JSON.stringify(state),before);
 state.reports.pop();
});
test('valid approval updates child and parent and returns the same report',()=>{
 const report=state.reports.find(x=>x.id==='existing');const result=mod.approveReport('existing','reviewer');assert.equal(result,report);assert.equal(result.status,'APPROVED');assert.equal(result.approvedByUserId,'reviewer');assert.ok(Number.isFinite(Date.parse(result.approvedAt)));assert.equal(state.reportingPeriods[0].status,'APPROVED');
});
test('missing report rejects with real typed error and preserves populated state',()=>{
 const before=JSON.stringify(state);assert.throws(()=>mod.approveReport('absent','reviewer'),e=>e.statusCode===404&&e.code==='NOT_FOUND');assert.equal(JSON.stringify(state),before);
});
