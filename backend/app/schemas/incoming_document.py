from pydantic import BaseModel
from datetime import datetime


class IncomingDocumentResponse(BaseModel):
    id: int
    elation_document_id: str | None = None
    source_vendor: str | None = None
    pdf_path: str
    ocr_text: str | None = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True