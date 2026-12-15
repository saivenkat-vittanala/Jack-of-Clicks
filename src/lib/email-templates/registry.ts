import type { ComponentType } from 'react'
import { template as newLeadNotificationTemplate } from './new-lead-notification'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/** Templates available to server-side feature code and the private email preview. */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'new-lead-notification': newLeadNotificationTemplate,
}
