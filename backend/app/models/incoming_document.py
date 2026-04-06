from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.sql import func
from app.db.session import Base


class IncomingDocument(Base):
    __tablename__ = "incoming_documents"

    id = Column(Integer, primary_key=True, index=True)
    elation_document_id = Column(String, nullable=True)
    source_vendor = Column(String, nullable=True)
    pdf_path = Column(String, nullable=False)
    ocr_text = Column(Text, nullable=True)
    status = Column(String, nullable=False, default="uploaded")
    created_at = Column(DateTime(timezone=True), server_default=func.now())