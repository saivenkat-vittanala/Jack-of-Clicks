import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";

import { submitContact } from "@/lib/contact.functions";

const CONTACT_FORM = "form.wpcf7-form";

function isContactForm(form: HTMLFormElement) {
  return form.matches(CONTACT_FORM) && Boolean(form.querySelector('[name="your-message"]'));
}

/** Connects the captured contact forms without changing their live-site markup or styling. */
export function useContactForms() {
  const submit = useServerFn(submitContact);

  useEffect(() => {
    const forms = Array.from(document.querySelectorAll<HTMLFormElement>(CONTACT_FORM)).filter(isContactForm);

    for (const form of forms) {
      for (const name of ["your-name", "your-email", "your-subject", "your-message"]) {
        form.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(`[name="${name}"]`)?.setAttribute("required", "");
      }
      form.setAttribute("novalidate", "");

      if (!form.querySelector('[name="website"]')) {
        const trapWrapper = document.createElement("div");
        trapWrapper.setAttribute("aria-hidden", "true");
        trapWrapper.style.cssText = "position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden;";
        const trap = document.createElement("input");
        trap.type = "text";
        trap.name = "website";
        trap.tabIndex = -1;
        trap.autocomplete = "off";
        trapWrapper.appendChild(trap);
        form.appendChild(trapWrapper);
      }
    }

    const onSubmit = async (event: Event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !isContactForm(form)) return;
      event.preventDefault();
      if (form.dataset["submitting"] === "true") return;

      const fields = new FormData(form);
      // The validation rules load only when a form is sent, so pages without a submission stay light.
      const { contactSubmissionSchema } = await import("@/lib/contact");
      const parsed = contactSubmissionSchema.safeParse({
        name: fields.get("your-name") ?? "",
        email: fields.get("your-email") ?? "",
        subject: fields.get("your-subject") ?? "",
        message: fields.get("your-message") ?? "",
        page: window.location.pathname,
        trap: fields.get("website") ?? "",
      });
      const response = form.querySelector<HTMLElement>(".wpcf7-response-output");
      const showMessage = (message: string) => {
        if (!response) return;
        response.textContent = message;
        response.style.display = "block";
        response.setAttribute("role", "status");
      };

      if (!parsed.success) {
        showMessage(parsed.error.issues[0]?.message ?? "Please check the form and try again.");
        return;
      }

      const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
      form.dataset["submitting"] = "true";
      if (button) button.disabled = true;
      showMessage("Sending your enquiry…");

      try {
        const result = await submit({ data: parsed.data });
        if (!result.ok) {
          showMessage(result.message);
          return;
        }
        form.reset();
        showMessage("Thank you. Your enquiry has been sent.");
      } catch {
        showMessage("Your enquiry could not be sent. Please try again.");
      } finally {
        delete form.dataset["submitting"];
        if (button) button.disabled = false;
      }
    };

    document.addEventListener("submit", onSubmit);
    return () => document.removeEventListener("submit", onSubmit);
  }, [submit]);
}
