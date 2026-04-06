from pydantic import BaseModel
from datetime import datetime


class WritebackEventResponse(BaseModel):
    id: int
    panel_id: int
    elation_patient_id: str | None = None
    elation_result_id_or_batch_id: str | None = None
    request_payload: str | None = None
    response_payload: str | None = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True