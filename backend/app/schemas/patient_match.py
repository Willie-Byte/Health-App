from pydantic import BaseModel


class PatientMatchResponse(BaseModel):
    panel_id: int
    patient_name: str | None = None
    dob: str | None = None
    patient_match_id: str | None = None
    patient_match_confidence: float | None = None
    match_status: str