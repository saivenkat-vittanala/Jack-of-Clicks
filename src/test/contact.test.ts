import { describe, expect, it } from "vitest";

import { contactSubmissionSchema } from "@/lib/contact";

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
