import type { ContactSubmission } from "./contact";

/** Column order of the "Leads" tab; the heading row in the sheet matches it. */
export const LEAD_SHEET_COLUMNS = ["Received (IST)", "Name", "Email", "Subject / Service", "Message", "Page", "Lead ID"] as const;

const IST = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** One sheet row for an enquiry, in LEAD_SHEET_COLUMNS order. */
export function leadSheetRow(id: string, lead: Pick<ContactSubmission, "name" | "email" | "subject" | "message" | "page">, receivedAt: Date): string[] {
  const parts = Object.fromEntries(IST.formatToParts(receivedAt).map((part) => [part.type, part.value]));
  const received = `${parts["year"]}-${parts["month"]}-${parts["day"]} ${parts["hour"]}:${parts["minute"]}`;
  return [received, lead.name, lead.email, lead.subject, lead.message, lead.page, id];
}
