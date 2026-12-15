import { leadSheetRow } from "./lead-sheet";
import type { ContactSubmission } from "./contact";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_sheets/v4";
// The "Jackofclicks Website Leads" spreadsheet; change this id to send leads to another sheet.
const LEAD_SPREADSHEET_ID = "12DXxmgSrkVuUgEi1QBUJB2WxLi6ZWkcEyw1eu8HCSyw";
const LEAD_RANGE = "Leads!A:G";

/** Adds one enquiry as a new row in the leads spreadsheet. Throws with the provider's status and body on failure. */
export async function appendLeadToSheet(id: string, lead: Pick<ContactSubmission, "name" | "email" | "subject" | "message" | "page">) {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const sheetsKey = process.env["GOOGLE_SHEETS_API_KEY"];
  if (!lovableKey || !sheetsKey) throw new Error("Google Sheets connection is not configured.");

  // RAW keeps visitor text as plain text, so a message starting with "=" can never run as a formula.
  const response = await fetch(
    `${GATEWAY_URL}/spreadsheets/${LEAD_SPREADSHEET_ID}/values/${LEAD_RANGE}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": sheetsKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ values: [leadSheetRow(id, lead, new Date())] }),
    },
  );
  if (!response.ok) {
    throw new Error(`Google Sheets request failed [${response.status}]: ${await response.text()}`);
  }
}
