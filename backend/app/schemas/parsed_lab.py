from pydantic import BaseModel


class ParsedLabResultResponse(BaseModel):
    id: int
    panel_id: int
    raw_test_name: str
    canonical_test_name: str | None = None
    loinc_code: str | None = None
    value: str | None = None
    units: str | None = None
    reference_range: str | None = None
    abnormal_flag: str | None = None
    validation_status: str | None = None

    class Config:
        from_attributes = True


class ParsedLabPanelResponse(BaseModel):
    id: int
    incoming_document_id: int
    patient_name: str | None = None
    dob: str | None = None
    collection_date: str | None = None
    reported_date: str | None = None
    patient_match_id: str | None = None
    patient_match_confidence: float | None = None
    parse_confidence: float | None = None
    review_status: str
    results: list[ParsedLabResultResponse] = []

    class Config:
        from_attributes = True