import json
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Body
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_user, require_admin
from app.models.user import User
from app.models.incoming_document import IncomingDocument
from app.models.parsed_lab_panel import ParsedLabPanel
from app.models.parsed_lab_result import ParsedLabResult
from app.models.review_audit import ReviewAudit
from app.models.writeback_event import WritebackEvent
from app.schemas.incoming_document import IncomingDocumentResponse
from app.schemas.extraction import ExtractionPreviewResponse
from app.schemas.parsed_lab import ParsedLabPanelResponse
from app.schemas.review import ReviewStatusUpdate, ReviewAuditResponse
from app.schemas.patient_match import PatientMatchResponse
from app.schemas.writeback import WritebackEventResponse
from app.services.ocr_service import run_local_ocr
from app.services.extraction_service import extract_header_fields, extract_lab_results
from app.services.patient_matcher import match_patient
from app.services.validation_service import validate_lab_result
from app.integrations.elation_client import send_lab_results_to_elation

router = APIRouter()

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


@router.post("/fax", response_model=IncomingDocumentResponse)
async def upload_fax(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    safe_filename = Path(file.filename).name
    file_path = UPLOAD_DIR / safe_filename

    with open(file_path, "wb") as buffer:
        contents = await file.read()
        buffer.write(contents)

    document = IncomingDocument(
        pdf_path=str(file_path),
        status="uploaded"
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    return document


@router.get("/documents", response_model=list[IncomingDocumentResponse])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    documents = db.query(IncomingDocument).order_by(IncomingDocument.id.desc()).all()
    return documents


@router.get("/documents/{document_id}", response_model=IncomingDocumentResponse)
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = db.query(IncomingDocument).filter(IncomingDocument.id == document_id).first()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    return document


@router.post("/documents/{document_id}/ocr", response_model=IncomingDocumentResponse)
def run_ocr_for_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = db.query(IncomingDocument).filter(IncomingDocument.id == document_id).first()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    try:
        extracted_text = run_local_ocr(document.pdf_path)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))

    document.ocr_text = extracted_text
    document.status = "ocr_complete"

    db.commit()
    db.refresh(document)

    return document


@router.post("/documents/{document_id}/extract", response_model=ExtractionPreviewResponse)
def extract_document_data(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = db.query(IncomingDocument).filter(IncomingDocument.id == document_id).first()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if not document.ocr_text:
        raise HTTPException(status_code=400, detail="OCR text not available. Run OCR first.")

    extracted_headers = extract_header_fields(document.ocr_text)
    extracted_results = extract_lab_results(document.ocr_text)

    return {
        "document_id": document.id,
        "patient_name": extracted_headers["patient_name"],
        "dob": extracted_headers["dob"],
        "sex": extracted_headers["sex"],
        "collection_date": extracted_headers["collection_date"],
        "reported_date": extracted_headers["reported_date"],
        "results": extracted_results,
        "source_text_preview": document.ocr_text[:500]
    }


@router.post("/documents/{document_id}/parse-and-save", response_model=ParsedLabPanelResponse)
def parse_and_save_document(
    document_id: int,
    payload: dict | None = Body(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = db.query(IncomingDocument).filter(IncomingDocument.id == document_id).first()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if not document.ocr_text:
        raise HTTPException(status_code=400, detail="OCR text not available. Run OCR first.")

    if payload:
        extracted_headers = {
            "patient_name": payload.get("patient_name"),
            "dob": payload.get("dob"),
            "sex": payload.get("sex"),
            "collection_date": payload.get("collection_date"),
            "reported_date": payload.get("reported_date"),
        }
        extracted_results = payload.get("results", [])
    else:
        extracted_headers = extract_header_fields(document.ocr_text)
        extracted_results = extract_lab_results(document.ocr_text)

    if not extracted_results:
        raise HTTPException(
            status_code=400,
            detail="No lab results extracted. Cannot create panel."
        )

    panel = ParsedLabPanel(
        incoming_document_id=document.id,
        patient_name=extracted_headers["patient_name"],
        dob=extracted_headers["dob"],
        collection_date=extracted_headers["collection_date"],
        reported_date=extracted_headers["reported_date"],
        patient_match_id=None,
        patient_match_confidence=None,
        parse_confidence=0.95,
        review_status="pending_review"
    )

    db.add(panel)
    db.commit()
    db.refresh(panel)

    for result in extracted_results:
        parsed_result = ParsedLabResult(
            panel_id=panel.id,
            raw_test_name=result.get("raw_test_name"),
            canonical_test_name=result.get("canonical_test_name"),
            loinc_code=result.get("loinc_code"),
            value=result.get("value"),
            units=result.get("units"),
            reference_range=result.get("reference_range"),
            abnormal_flag=result.get("flag"),
            validation_status=result.get("validation_status")
        )
        db.add(parsed_result)

    db.commit()

    saved_panel = db.query(ParsedLabPanel).filter(ParsedLabPanel.id == panel.id).first()
    return saved_panel


@router.get("/parsed-panels", response_model=list[ParsedLabPanelResponse])
def list_parsed_panels(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    panels = db.query(ParsedLabPanel).order_by(ParsedLabPanel.id.desc()).all()
    return panels


@router.get("/parsed-panels/{panel_id}", response_model=ParsedLabPanelResponse)
def get_parsed_panel(
    panel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    panel = db.query(ParsedLabPanel).filter(ParsedLabPanel.id == panel_id).first()

    if not panel:
        raise HTTPException(status_code=404, detail="Parsed panel not found")

    return panel


@router.patch("/parsed-panels/{panel_id}/results/{result_id}")
def update_parsed_result(
    panel_id: int,
    result_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = db.query(ParsedLabResult).filter(
        ParsedLabResult.id == result_id,
        ParsedLabResult.panel_id == panel_id
    ).first()

    if not result:
        raise HTTPException(status_code=404, detail="Result not found")

    before = {
        "value": result.value,
        "units": result.units,
        "reference_range": result.reference_range,
        "abnormal_flag": result.abnormal_flag,
        "validation_status": result.validation_status,
    }

    if "value" in payload:
        result.value = payload["value"]

    if "units" in payload:
        result.units = payload["units"]

    if "reference_range" in payload:
        result.reference_range = payload["reference_range"]

    if "abnormal_flag" in payload:
        result.abnormal_flag = payload["abnormal_flag"]

    result.validation_status = validate_lab_result({
        "raw_test_name": result.raw_test_name,
        "loinc_code": result.loinc_code,
        "value": result.value,
        "units": result.units,
        "reference_range": result.reference_range,
        "flag": result.abnormal_flag,
    })

    after = {
        "value": result.value,
        "units": result.units,
        "reference_range": result.reference_range,
        "abnormal_flag": result.abnormal_flag,
        "validation_status": result.validation_status,
    }

    audit = ReviewAudit(
        panel_id=panel_id,
        reviewer_name=current_user.full_name,
        action=f"parsed_result_updated:{result.raw_test_name}",
        corrections_json=json.dumps({
            "result_id": result.id,
            "raw_test_name": result.raw_test_name,
            "before": before,
            "after": after,
        })
    )

    db.add(audit)
    db.commit()
    db.refresh(result)

    return result


@router.patch("/parsed-panels/{panel_id}/review-status", response_model=ParsedLabPanelResponse)
def update_review_status(
    panel_id: int,
    payload: ReviewStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    panel = db.query(ParsedLabPanel).filter(ParsedLabPanel.id == panel_id).first()

    if not panel:
        raise HTTPException(status_code=404, detail="Parsed panel not found")

    panel.review_status = payload.review_status

    audit = ReviewAudit(
        panel_id=panel.id,
        reviewer_name=current_user.full_name,
        action=f"review_status_changed_to_{payload.review_status}",
        corrections_json=None
    )

    db.add(audit)
    db.commit()

    updated_panel = db.query(ParsedLabPanel).filter(ParsedLabPanel.id == panel_id).first()
    return updated_panel


@router.patch("/parsed-panels/{panel_id}/reset-review", response_model=ParsedLabPanelResponse)
def reset_review_status(
    panel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    panel = db.query(ParsedLabPanel).filter(ParsedLabPanel.id == panel_id).first()

    if not panel:
        raise HTTPException(status_code=404, detail="Parsed panel not found")

    panel.review_status = "pending_review"

    audit = ReviewAudit(
        panel_id=panel.id,
        reviewer_name=current_user.full_name,
        action="review_status_reset_to_pending_review",
        corrections_json=None
    )

    db.add(audit)
    db.commit()
    db.refresh(panel)

    return panel


@router.get("/parsed-panels/{panel_id}/audit", response_model=list[ReviewAuditResponse])
def get_panel_audit(
    panel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    audits = (
        db.query(ReviewAudit)
        .filter(ReviewAudit.panel_id == panel_id)
        .order_by(ReviewAudit.id.desc())
        .all()
    )
    return audits


@router.post("/parsed-panels/{panel_id}/match-patient", response_model=PatientMatchResponse)
def match_patient_for_panel(
    panel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    panel = db.query(ParsedLabPanel).filter(ParsedLabPanel.id == panel_id).first()

    if not panel:
        raise HTTPException(status_code=404, detail="Parsed panel not found")

    match_result = match_patient(panel.patient_name, panel.dob)

    panel.patient_match_id = match_result["patient_match_id"]
    panel.patient_match_confidence = match_result["patient_match_confidence"]

    db.commit()
    db.refresh(panel)

    return {
        "panel_id": panel.id,
        "patient_name": panel.patient_name,
        "dob": panel.dob,
        "patient_match_id": panel.patient_match_id,
        "patient_match_confidence": panel.patient_match_confidence,
        "match_status": match_result["match_status"]
    }


@router.post("/parsed-panels/{panel_id}/writeback", response_model=WritebackEventResponse)
def writeback_panel(
    panel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    panel = db.query(ParsedLabPanel).filter(ParsedLabPanel.id == panel_id).first()

    if not panel:
        raise HTTPException(status_code=404, detail="Parsed panel not found")

    if panel.review_status != "approved":
        raise HTTPException(status_code=400, detail="Panel must be approved before writeback")

    if not panel.patient_match_id:
        raise HTTPException(status_code=400, detail="Patient match required before writeback")

    results = db.query(ParsedLabResult).filter(ParsedLabResult.panel_id == panel.id).all()

    if not results:
        raise HTTPException(status_code=400, detail="No parsed lab results found")

    invalid_results = [result for result in results if result.validation_status != "valid"]
    if invalid_results:
        raise HTTPException(status_code=400, detail="All results must be valid before writeback")

    try:
        writeback_result = send_lab_results_to_elation(panel, results)

        event = WritebackEvent(
            panel_id=panel.id,
            elation_patient_id=panel.patient_match_id,
            elation_result_id_or_batch_id=writeback_result["elation_result_id_or_batch_id"],
            request_payload=writeback_result["request_payload"],
            response_payload=writeback_result["response_payload"],
            status=writeback_result["status"]
        )

        db.add(event)
        db.commit()
        db.refresh(event)

        audit = ReviewAudit(
            panel_id=panel.id,
            reviewer_name=current_user.full_name,
            action="writeback_triggered",
            corrections_json=None
        )
        db.add(audit)
        db.commit()

        return event

    except Exception as e:
        failed_event = WritebackEvent(
            panel_id=panel.id,
            elation_patient_id=panel.patient_match_id,
            elation_result_id_or_batch_id=None,
            request_payload=None,
            response_payload=str(e),
            status="failed"
        )

        db.add(failed_event)
        db.commit()
        db.refresh(failed_event)

        raise HTTPException(status_code=500, detail=f"Writeback failed: {str(e)}")


@router.get("/parsed-panels/{panel_id}/writeback-events", response_model=list[WritebackEventResponse])
def list_writeback_events(
    panel_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    events = (
        db.query(WritebackEvent)
        .filter(WritebackEvent.panel_id == panel_id)
        .order_by(WritebackEvent.id.desc())
        .all()
    )
    return events