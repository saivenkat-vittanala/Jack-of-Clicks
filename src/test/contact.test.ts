import React from "react";
import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";

import { contactSubmissionSchema } from "@/lib/contact";
import { LEAD_SHEET_COLUMNS, leadSheetRow } from "@/lib/lead-sheet";
import { TEMPLATES } from "@/lib/email-templates/registry";

const validSubmission = {
  name: "Test Sender",
  email: "sender@example.com",
  subject: "SEO consultation",
  message: "Please contact me about an SEO consultation.",
  page: "/contact",
  trap: "",
};

describe("contact submissions", () => {
  it("accepts a complete enquiry from a website page", () => {
    expect(contactSubmissionSchema.parse(validSubmission)).toEqual(validSubmission);
  });

  it("rejects an invalid visitor email address", () => {
    expect(contactSubmissionSchema.safeParse({ ...validSubmission, email: "not-an-email" }).success).toBe(false);
  });

  it("rejects an empty message", () => {
    expect(contactSubmissionSchema.safeParse({ ...validSubmission, message: "   " }).success).toBe(false);
  });

  it("rejects a submission page that is not an internal path", () => {
    expect(contactSubmissionSchema.safeParse({ ...validSubmission, page: "https://example.com" }).success).toBe(false);
  });
});

describe("lead notification email", () => {
  it("always sends new enquiries to the owner's chosen Gmail address", () => {
    const template = TEMPLATES["new-lead-notification"];
    expect(template?.to).toBe("vnarsimhan@gmail.com");
    expect(template?.displayName).toBe("New website lead");
  });

  it("includes the visitor's contact details, service, message and source page", async () => {
    const template = TEMPLATES["new-lead-notification"];
    if (!template) throw new Error("Lead notification template is missing");
    const html = await render(React.createElement(template.component, validSubmission));
    expect(html).toContain("Test Sender");
    expect(html).toContain("sender@example.com");
    expect(html).toContain("SEO consultation");
    expect(html).toContain("Please contact me about an SEO consultation.");
    expect(html).toContain("https://jackofclicks.com/contact");
  });
});

describe("lead sheet rows", () => {
  it("writes one value per sheet column, with the time in India", () => {
    const row = leadSheetRow("lead-1", validSubmission, new Date("2026-12-15T07:19:00Z"));
    expect(row).toHaveLength(LEAD_SHEET_COLUMNS.length);
    expect(row).toEqual([
      "2026-12-15 12:49",
      "Test Sender",
      "sender@example.com",
      "SEO consultation",
      "Please contact me about an SEO consultation.",
      "/contact",
      "lead-1",
    ]);
  });
});
