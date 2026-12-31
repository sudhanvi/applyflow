from datetime import date
from typing import Literal
from pydantic import BaseModel, Field

ApplicationType = Literal["Job", "Internship", "PhD", "Research Assistantship", "Postdoc", "Other"]
EventType = Literal[
    "APPLICATION_RECEIVED", "UNDER_REVIEW", "ASSESSMENT_INVITATION",
    "SHORTLISTED", "INTERVIEW_INVITATION", "INTERVIEW_SCHEDULED",
    "INTERVIEW_RESCHEDULED", "INTERVIEW_COMPLETED", "OFFER_RECEIVED",
    "OFFER_REVISED", "OFFER_ACCEPTED", "OFFER_DECLINED", "REJECTION",
    "APPLICATION_WITHDRAWN", "POSITION_CLOSED", "OTHER"
]
ApplicationStatus = Literal[
    "Applied", "Under Review", "Assessment", "Shortlisted", "Interview",
    "Offer Received", "Accepted", "Declined", "Rejected", "Withdrawn",
    "Closed", "Needs Review"
]

class ClassificationRequest(BaseModel):
    subject: str = Field(default="", max_length=1000)
    sender: str = Field(default="", max_length=1000)
    date: str = Field(default="", max_length=100)
    snippet: str = Field(default="", max_length=12000)
    body: str = Field(default="", max_length=30000)
    thread_id: str = Field(default="", max_length=200)
    has_attachments: bool = False

class ClassificationResult(BaseModel):
    is_application_related: bool
    company: str | None = None
    position: str | None = None
    application_type: ApplicationType = "Other"
    country: str | None = None
    contact: str | None = None
    event_type: EventType = "OTHER"
    status: ApplicationStatus = "Needs Review"
    event_date: str | None = None
    interview_date: str | None = None
    deadline: str | None = None
    confidence: float = Field(ge=0, le=1)
    review_required: bool
    evidence_summary: str = Field(default="", max_length=500)
