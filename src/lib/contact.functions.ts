import { createServerFn } from "@tanstack/react-start";

import { contactSubmissionSchema } from "./contact";

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((input) => contactSubmissionSchema.parse(input))
  .handler(async ({ data }) => {
    const { name, email, subject, message, page, trap } = data;
    const id = crypto.randomUUID();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("contact_submissions").insert({
      id,
      name,
      email,
      subject,
      message,
      page,
    });

    if (error) {
      console.error("Contact submission could not be stored:", error.message);
      return { ok: false as const, message: "Your enquiry could not be sent. Please try again." };
    }

    // Automated submissions are retained for review but do not consume the shared email allowance.
    if (trap) return { ok: true as const };

    // The enquiry is already stored, so a spreadsheet outage must not lose the visitor's confirmation.
    try {
      const { appendLeadToSheet } = await import("./lead-sheet.server");
      await appendLeadToSheet(id, { name, email, subject, message, page });
    } catch (sheetError) {
      console.error("Lead could not be added to the Google Sheet:", sheetError instanceof Error ? sheetError.message : sheetError);
    }

    const { notifyOwner } = await import("@lovable.dev/email-js");
    await notifyOwner(
      {
        subject: "New Jackofclicks website enquiry",
        text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\nPage: ${page}\n\n${message}`,
        replyTo: email,
      },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `contact-${id}` },
    );

    return { ok: true as const };
  });
