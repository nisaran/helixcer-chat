import { businessToday } from './plans.js';

const TEMPLATE_VAR = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;

function pad2(value) {
  return String(Math.max(0, Number(value) || 0)).padStart(2, '0');
}

function parseBusinessDate(value) {
  const text = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const date = new Date(`${text}T00:00:00Z`);
  return Number.isFinite(date.getTime()) ? date : null;
}

function calendarParts(date) {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate()
  };
}

function compareMonthDay(month, day, refMonth, refDay) {
  if (month !== refMonth) return month > refMonth ? 1 : -1;
  if (day !== refDay) return day > refDay ? 1 : -1;
  return 0;
}

export function isLeapYear(year) {
  const value = Number(year);
  return (value % 4 === 0 && value % 100 !== 0) || value % 400 === 0;
}

/** February 29 falls on 28 February when the year is not a leap year. */
export function effectiveCalendarDay(month, day, year) {
  const monthNumber = Number(month) || 0;
  const dayNumber = Number(day) || 0;
  if (monthNumber === 2 && dayNumber === 29 && !isLeapYear(year)) return 28;
  return dayNumber;
}

export function daysInMonth(month) {
  const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[Number(month) - 1] || 31;
}

/** @param {{ financialYearStartMonth?: number, financialYearStartDay?: number }} config */
export function financialYearStartYear(config, date) {
  const { year, month, day } = calendarParts(date);
  const startMonth = Math.min(12, Math.max(1, Number(config.financialYearStartMonth) || 4));
  const startDay = effectiveCalendarDay(
    startMonth,
    Math.min(31, Math.max(1, Number(config.financialYearStartDay) || 1)),
    year
  );
  const onOrAfterStart = compareMonthDay(month, day, startMonth, startDay) >= 0;
  return onOrAfterStart ? year : year - 1;
}

/** Short FY token for templates: two-digit start + two-digit end, no separator (e.g. 2425). */
export function financialYearLabel(config, date) {
  const startYear = financialYearStartYear(config, date);
  const endYear = startYear + 1;
  return `${String(startYear).slice(-2)}${String(endYear).slice(-2)}`;
}

/** Long FY token: four-digit start + two-digit end, no separator (e.g. 202425). */
export function financialYearLabelLong(config, date) {
  const startYear = financialYearStartYear(config, date);
  return `${startYear}${String(startYear + 1).slice(-2)}`;
}

export function invoiceSequencePeriodKey(config, dateText = businessToday()) {
  const resetMonth = Number(config.invoiceResetMonth) || 0;
  const resetDay = Number(config.invoiceResetDay) || 0;
  if (resetMonth < 1 || resetDay < 1) return 'all';
  const date = parseBusinessDate(dateText) || new Date();
  const parts = calendarParts(date);
  const effectiveResetDay = effectiveCalendarDay(resetMonth, resetDay, parts.year);
  const resetOnOrAfterStart = compareMonthDay(
    parts.month,
    parts.day,
    resetMonth,
    effectiveResetDay
  ) >= 0;
  const year = parts.year;
  const periodYear = resetOnOrAfterStart ? year : year - 1;
  return `${periodYear}-${pad2(resetMonth)}-${pad2(resetDay)}`;
}

function sequenceNumber(config, number) {
  const padding = Math.min(8, Math.max(1, Number(config.invoiceNumberPadding) || 4));
  const value = Math.max(1, Number(number) || 1);
  return String(value).padStart(padding, '0');
}

export function invoiceNumberVariables(config, { number, dateText = businessToday() } = {}) {
  const date = parseBusinessDate(dateText) || new Date();
  const { year, month, day } = calendarParts(date);
  const seq = sequenceNumber(config, number);
  return {
    NO: seq,
    SEQ: seq,
    FY: financialYearLabel(config, date),
    FY_LONG: financialYearLabelLong(config, date),
    YYYY: String(year),
    YY: String(year).slice(-2),
    MM: pad2(month),
    DD: pad2(day)
  };
}

export function renderInvoiceTemplate(template, variables) {
  const source = String(template ?? '');
  return source.replace(TEMPLATE_VAR, (_match, key) => {
    const normalized = String(key || '').toUpperCase();
    return Object.prototype.hasOwnProperty.call(variables, normalized)
      ? String(variables[normalized])
      : '';
  });
}

export function formatInvoiceNumber(config, number = config.invoiceNextNumber, dateText = businessToday()) {
  const variables = invoiceNumberVariables(config, { number, dateText });
  const prefix = String(config.invoicePrefix ?? '');
  const suffix = String(config.invoiceSuffix ?? '');
  const combined = `${prefix}${suffix}`;
  let result = renderInvoiceTemplate(prefix, variables) + renderInvoiceTemplate(suffix, variables);
  if (!/\{\{\s*(NO|SEQ)\s*\}\}/i.test(combined)) {
    result += variables.NO;
  }
  return result;
}

export function cleanDayMonth(value, label, { allowZero = false } = {}) {
  if (value === '' || value === null || value === undefined) return allowZero ? 0 : 0;
  const number = Number(value);
  if (!Number.isInteger(number)) {
    throw Object.assign(new Error(`${label} must be a whole number.`), { status: 400 });
  }
  const max = label.toLowerCase().includes('month') ? 12 : 31;
  if (allowZero && number === 0) return 0;
  if (number < 1 || number > max) {
    throw Object.assign(new Error(`${label} must be between 1 and ${max}.`), { status: 400 });
  }
  return number;
}

export function assertDayFitsMonth(day, month, label) {
  const dayNumber = Number(day) || 0;
  const monthNumber = Number(month) || 0;
  if (dayNumber < 1 || monthNumber < 1) return;
  if (dayNumber > daysInMonth(monthNumber)) {
    throw Object.assign(new Error(`${label} is not valid for the selected month.`), { status: 400 });
  }
}

export function cleanInvoiceTemplate(value, label, max = 80) {
  const text = String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, '').trim();
  if (text.length > max) {
    throw Object.assign(new Error(`${label} must be ${max} characters or fewer.`), { status: 400 });
  }
  return text;
}