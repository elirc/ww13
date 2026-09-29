/**
 * What this file does:
 * Houses UI-safe formatting helpers so pages and components do not sprinkle formatting logic everywhere.
 * What calls it:
 * Shared UI components and portal pages.
 * What it calls:
 * Built-in Intl formatters.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Repeating locale and currency formatting inline in every component, which makes presentation drift over time.
 */

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

export function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}
