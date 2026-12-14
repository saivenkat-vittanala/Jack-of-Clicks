import { z } from "zod";

export const contactSubmissionSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100, "Name must be 100 characters or fewer."),
  email: z.string().trim().email("Please enter a valid email address.").max(255, "Email must be 255 characters or fewer."),
  subject: z.string().trim().min(1, "Please enter a subject.").max(200, "Subject must be 200 characters or fewer."),
  message: z.string().trim().min(1, "Please enter your message.").max(5000, "Message must be 5,000 characters or fewer."),
  page: z.string().trim().regex(/^\/[a-zA-Z0-9/_-]*$/, "Invalid submission page.").max(300),
  trap: z.string().max(200),
});

export type ContactSubmission = z.infer<typeof contactSubmissionSchema>;
