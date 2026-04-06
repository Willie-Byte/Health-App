from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.db.session import Base


class WritebackEvent(Base):
    __tablename__ = "writeback_events"

    id = Column(Integer, primary_key=True, index=True)
    panel_id = Column(Integer, ForeignKey("parsed_lab_panels.id"), nullable=False)
    elation_patient_id = Column(String, nullable=True)
    elation_result_id_or_batch_id = Column(String, nullable=True)
    request_payload = Column(Text, nullable=True)
    response_payload = Column(Text, nullable=True)
    status = Column(String, nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())