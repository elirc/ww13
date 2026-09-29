/**
 * What this file does:
 * Persists audit entries and internal notifications for the demo platform.
 * What calls it:
 * Services whenever they complete a state-changing action or scheduled job.
 * What it calls:
 * `src/lib/db/store.ts` and the ID helper.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Logging only the success message and skipping actor/context details needed to investigate production issues.
 */

import { mutateStore, readStore } from "@/lib/db/store";
import { createId } from "@/lib/utils/ids";
import type {
  AuditAction,
  AuditEntryRecord,
  NotificationRecord,
} from "@/types/domain";

export function addAuditEntry(input: {
  actorUserId: string;
  actorOrganizationId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  detail: string;
}): AuditEntryRecord {
  const entry: AuditEntryRecord = {
    id: createId("audit"),
    ...input,
    createdAt: new Date().toISOString(),
  };

  mutateStore((state) => {
    state.auditEntries.unshift(entry);
  });

  return entry;
}

export function addNotification(input: {
  organizationId: string;
  title: string;
  message: string;
}): NotificationRecord {
  const notification: NotificationRecord = {
    id: createId("notify"),
    ...input,
    createdAt: new Date().toISOString(),
  };

  mutateStore((state) => {
    state.notifications.unshift(notification);
  });

  return notification;
}

export function listNotificationsForOrganization(organizationId: string): NotificationRecord[] {
  return readStore().notifications.filter(
    (notification) => notification.organizationId === organizationId,
  );
}
