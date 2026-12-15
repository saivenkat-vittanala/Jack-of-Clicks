import React from "react";
import { Body, Button, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

interface Props {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  page?: string;
  submissionId?: string;
}

const NewLeadNotification = ({ name, email, subject, message, page, submissionId }: Props) => {
  const visitorName = name || "Website visitor";
  const visitorEmail = email || "Not provided";
  const pagePath = page || "/";
  const pageUrl = `https://jackofclicks.com${pagePath}`;

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>New website enquiry from {visitorName}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={header}>
            <Text style={brand}>Jackofclicks</Text>
            <Heading style={heading}>New website enquiry</Heading>
            <Text style={intro}>A visitor submitted an enquiry through your website.</Text>
          </Section>

          <Section style={details}>
            <Text style={label}>Name</Text>
            <Text style={value}>{visitorName}</Text>
            <Text style={label}>Email</Text>
            <Text style={value}>{visitorEmail}</Text>
            <Text style={label}>Service or subject</Text>
            <Text style={value}>{subject || "General enquiry"}</Text>
            <Text style={label}>Message</Text>
            <Text style={messageStyle}>{message || "No message provided."}</Text>
            <Text style={label}>Submitted from</Text>
            <Link href={pageUrl} style={pageLink}>{pagePath}</Link>
          </Section>

          {email ? (
            <Section style={action}>
              <Button href={`mailto:${email}`} style={button}>Reply to {visitorName}</Button>
            </Section>
          ) : null}

          <Hr style={rule} />
          <Text style={footer}>This enquiry is also saved in your website records and Google Sheet.</Text>
          {submissionId ? <Text style={reference}>Reference: {submissionId}</Text> : null}
        </Container>
      </Body>
    </Html>
  );
};

export const template = {
  component: NewLeadNotification,
  subject: (data: Record<string, unknown>) => `New website enquiry${data["subject"] ? `: ${String(data["subject"])}` : ""}`,
  displayName: "New website lead",
  previewData: {
    name: "Jane Smith",
    email: "jane@example.com",
    subject: "SEO consultation",
    message: "I would like to discuss an SEO strategy for our business.",
    page: "/contact",
    submissionId: "preview-enquiry",
  },
  to: "vnarsimhan@gmail.com",
} satisfies TemplateEntry;

const main = { backgroundColor: "#ffffff", fontFamily: "Inter, Arial, sans-serif", padding: "24px 0" };
const container = { maxWidth: "600px", margin: "0 auto", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" };
const header = { backgroundColor: "#1B96D1", padding: "30px 32px" };
const brand = { color: "#ffffff", fontSize: "16px", fontWeight: "700", letterSpacing: "0.4px", margin: "0 0 20px" };
const heading = { color: "#ffffff", fontSize: "28px", lineHeight: "34px", margin: "0 0 10px" };
const intro = { color: "#ffffff", fontSize: "15px", lineHeight: "22px", margin: "0" };
const details = { padding: "28px 32px 8px" };
const label = { color: "#52606d", fontSize: "12px", fontWeight: "700", letterSpacing: "0.7px", textTransform: "uppercase" as const, margin: "0 0 5px" };
const value = { color: "#111827", fontSize: "16px", lineHeight: "24px", margin: "0 0 20px" };
const messageStyle = { ...value, whiteSpace: "pre-wrap" as const };
const pageLink = { color: "#1B96D1", fontSize: "16px", lineHeight: "24px", textDecoration: "underline" };
const action = { padding: "12px 32px 28px" };
const button = { backgroundColor: "#111111", borderRadius: "6px", color: "#ffffff", display: "inline-block", fontSize: "15px", fontWeight: "600", padding: "13px 22px", textDecoration: "none" };
const rule = { borderColor: "#e5e7eb", margin: "0 32px" };
const footer = { color: "#52606d", fontSize: "13px", lineHeight: "20px", padding: "0 32px", margin: "20px 0 8px" };
const reference = { color: "#7b8794", fontSize: "11px", lineHeight: "18px", padding: "0 32px", margin: "0 0 24px", wordBreak: "break-all" as const };
