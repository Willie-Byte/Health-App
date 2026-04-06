from sqlalchemy import Column, Integer, String, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.db.session import Base


class ParsedLabPanel(Base):
    __tablename__ = "parsed_lab_panels"

    id = Column(Integer, primary_key=True, index=True)
    incoming_document_id = Column(Integer, ForeignKey("incoming_documents.id"), nullable=False)
    patient_name = Column(String, nullable=True)
    dob = Column(String, nullable=True)
    collection_date = Column(String, nullable=True)
    reported_date = Column(String, nullable=True)
    patient_match_id = Column(String, nullable=True)
    patient_match_confidence = Column(Float, nullable=True)
    parse_confidence = Column(Float, nullable=True)
    review_status = Column(String, nullable=False, default="pending_review")

    results = relationship("ParsedLabResult", backref="panel", cascade="all, delete-orphan")