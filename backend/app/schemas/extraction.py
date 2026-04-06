from pydantic import BaseModel


class ExtractedLabResult(BaseModel):
    raw_test_name: str
    canonical_test_name: str | None = None
    loinc_code: str | None = None
    value: str | None = None
    units: str | None = None
    reference_range: str | None = None
    flag: str | None = None
    validation_status: str | None = None


class ExtractionPreviewResponse(BaseModel):
    document_id: int
    patient_name: str | None = None
    dob: str | None = None
    sex: str | None = None
    collection_date: str | None = None
    reported_date: str | None = None
    results: list[ExtractedLabResult] = []
    source_text_preview: str | None = None