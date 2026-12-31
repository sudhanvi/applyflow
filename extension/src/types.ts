export type EventType =
  | "APPLICATION_RECEIVED" | "UNDER_REVIEW" | "ASSESSMENT_INVITATION"
  | "SHORTLISTED" | "INTERVIEW_INVITATION" | "INTERVIEW_SCHEDULED"
  | "INTERVIEW_RESCHEDULED" | "INTERVIEW_COMPLETED" | "OFFER_RECEIVED"
  | "OFFER_REVISED" | "OFFER_ACCEPTED" | "OFFER_DECLINED" | "REJECTION"
  | "APPLICATION_WITHDRAWN" | "POSITION_CLOSED" | "OTHER";

export interface Classification {
  is_application_related: boolean;
  company: string | null;
  position: string | null;
  application_type: string;
  country: string | null;
  contact: string | null;
  event_type: EventType;
  status: string;
  event_date: string | null;
  interview_date: string | null;
  deadline: string | null;
  confidence: number;
  review_required: boolean;
  evidence_summary: string;
}

export interface GmailMessage {
  id: string;
  threadId: string;
  subject: string;
  sender: string;
  date: string;
  snippet: string;
  body: string;
  hasAttachments: boolean;
}
