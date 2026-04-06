from pydantic import BaseModel, field_validator
from datetime import datetime


ALLOWED_REVIEW_STATUSES = {
    "pending_review",
    "approved",
    "rejected",
    "needs_correction"
}


class ReviewStatusUpdate(BaseModel):
    review_status: str

    @field_validator("review_status")
    @classmethod
    def validate_review_status(cls, value: str) -> str:
        normalized = value.strip().lower()

        if normalized not in ALLOWED_REVIEW_STATUSES:
            raise ValueError(
                "review_status must be one of: pending_review, approved, rejected, needs_correction"
            )

        return normalized


class ReviewAuditResponse(BaseModel):
    id: int
    panel_id: int
    reviewer_name: str
    action: str
    corrections_json: str | None = None
    timestamp: datetime

    class Config:
        from_attributes = True