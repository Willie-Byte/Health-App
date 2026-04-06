from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.db.session import Base


class ReviewAudit(Base):
    __tablename__ = "review_audit"

    id = Column(Integer, primary_key=True, index=True)
    panel_id = Column(Integer, ForeignKey("parsed_lab_panels.id"), nullable=False)
    reviewer_name = Column(String, nullable=False)
    action = Column(String, nullable=False)
    corrections_json = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())