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

    // The enquiry is already stored and added to the sheet, so an email outage must not lose it.
    try {
      const { sendTemplateEmail } = await import("./email-templates/send-email");
      await sendTemplateEmail("new-lead-notification", "vnarsimhan@gmail.com", {
        templateData: { name, email, subject, message, page, submissionId: id },
        replyTo: email,
        idempotencyKey: `new-lead-notification-${id}`,
      });
    } catch (emailError) {
      console.error("Lead notification email could not be sent:", emailError instanceof Error ? emailError.message : emailError);
    }

    return { ok: true as const };
  });
