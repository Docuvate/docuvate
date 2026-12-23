// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/*
 * A field role says what a value stands for (a due date, a notice deadline, an amount to pay),
 * independent of its type, which still decides parsing and validation. Deadlines, the calendar
 * feed and (later) automations read roles, so one schema field feeds every view.
 */

export const DATE_FIELD_ROLES = [
  'due',
  'deadline',
  'notice_deadline',
  'term_end',
  'valid_until',
  'appointment',
] as const;
export type DateFieldRole = (typeof DATE_FIELD_ROLES)[number];

export const AMOUNT_FIELD_ROLES = ['payable', 'receivable'] as const;
export type AmountFieldRole = (typeof AMOUNT_FIELD_ROLES)[number];

/** Documents with the same reference belong to one case: a contract with its amendments, an order
 * with its part and final invoices. */
export const REFERENCE_FIELD_ROLE = 'reference';

export const SCHEMA_FIELD_ROLES = [
  ...DATE_FIELD_ROLES,
  ...AMOUNT_FIELD_ROLES,
  REFERENCE_FIELD_ROLE,
] as const;
export type SchemaFieldRole = (typeof SCHEMA_FIELD_ROLES)[number];

/** German UI names; the calendar uses them as event prefixes. */
export const SCHEMA_FIELD_ROLE_LABELS: Record<SchemaFieldRole, string> = {
  due: 'Fälligkeit',
  deadline: 'Frist',
  notice_deadline: 'Kündbar bis',
  term_end: 'Laufzeitende',
  valid_until: 'Gültig bis',
  appointment: 'Termin',
  payable: 'Zu zahlen',
  receivable: 'Zu erhalten',
  reference: 'Vorgang',
};

export const SCHEMA_FIELD_ROLE_LABELS_EN: Record<SchemaFieldRole, string> = {
  due: 'Due date',
  deadline: 'Deadline',
  notice_deadline: 'Cancel by',
  term_end: 'End of term',
  valid_until: 'Valid until',
  appointment: 'Appointment',
  payable: 'Payable',
  receivable: 'Receivable',
  reference: 'Case',
};

export function isDateFieldRole(role: string | null | undefined): role is DateFieldRole {
  return (DATE_FIELD_ROLES as readonly string[]).includes(role ?? '');
}

export function isAmountFieldRole(role: string | null | undefined): role is AmountFieldRole {
  return (AMOUNT_FIELD_ROLES as readonly string[]).includes(role ?? '');
}

/** Date roles need a date field, amount roles a currency or number field, a reference text. */
export function fieldRoleFitsType(role: SchemaFieldRole, fieldType: string): boolean {
  if (isDateFieldRole(role)) return fieldType === 'date';
  if (role === REFERENCE_FIELD_ROLE) return fieldType === 'text';
  return fieldType === 'currency' || fieldType === 'number' || fieldType === 'decimal';
}

/** Days before the date when a reminder is due (e-mail digest; alarms in the calendar feed). */
export const DEADLINE_REMIND_DAYS: Record<DateFieldRole, number> = {
  due: 3,
  deadline: 3,
  notice_deadline: 14,
  term_end: 30,
  valid_until: 14,
  appointment: 1,
};

/** E-mail reminders of the signed-in person. */
export interface DeadlineReminderSettingsDto {
  enabled: boolean;
  /** False when the instance cannot send mail; reminders then stay off. */
  mailConfigured: boolean;
  /** Address the reminders go to. */
  email: string | null;
  /** IANA name; reminders leave at 7:00 there. */
  timeZone: string;
}

export interface UpdateDeadlineReminderSettingsRequest {
  enabled?: boolean;
  timeZone?: string;
}

/** One dated value with a date role, from the current values of a document. */
export interface DeadlineDto {
  documentId: string;
  documentTitle: string;
  schemaId: string;
  schemaName: string;
  fieldKey: string;
  fieldLabel: string;
  role: DateFieldRole;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  /** True when a person confirmed or entered the date; otherwise it is a recognition proposal. */
  confirmed: boolean;
  confidence: number | null;
  /** The document's amount with a payable or receivable role in the same schema, if any. */
  amount: {
    value: number;
    /** ISO 4217 code when the value names one; null otherwise (never summed with others). */
    currency: string | null;
    role: AmountFieldRole;
    confirmed: boolean;
  } | null;
}

/** A value in a field with a date role that does not name one clear date. */
export interface UnreadableDeadlineDto {
  documentId: string;
  documentTitle: string;
  fieldKey: string;
  fieldLabel: string;
  role: DateFieldRole;
  /** The value as it stands in the document. */
  text: string;
}

export interface DeadlineListDto {
  from: string;
  to: string;
  items: DeadlineDto[];
  /** Independent of the range: these would otherwise be missing without a word. */
  unreadable: UnreadableDeadlineDto[];
}

/** The private calendar subscription link of the signed-in user (or workspace scope). */
export interface CalendarFeedDto {
  /** Full https URL to paste into a calendar app; null when none is active. */
  url: string | null;
  createdAt: string | null;
  /** Last time a calendar app fetched the feed; confirms the subscription works. */
  lastFetchedAt: string | null;
}
