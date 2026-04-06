# Faxed Labs to EMR Prototype

## Overview

This project is a backend prototype for ingesting faxed lab documents, extracting structured lab data, validating it, and preparing it for safe writeback into an EMR such as Elation.

The goal is to avoid treating this as just an OCR project. The system is designed as a clinical data pipeline with review, auditability, patient matching, and controlled writeback.

## Current Stack

- FastAPI
- SQLAlchemy
- SQLite for local development
- Python virtual environment
- Local file storage for uploaded documents
- Stubbed OCR and Elation integration for safe local testing

## Current Workflow

The backend currently supports this flow:

1. Upload a lab document
2. Save the uploaded file locally
3. Save the incoming document record in the database
4. Run a local OCR stub
5. Extract patient header fields
6. Extract lab result rows
7. Map lab tests to canonical names and LOINC codes
8. Validate parsed results
9. Save parsed panel and parsed results to the database
10. Update review status
11. Log review actions in an audit trail
12. Run patient matching stub
13. Run writeback stub and save request/response history
14. Handle both successful and failed writeback attempts

## What Works Right Now

### Document Intake
- `POST /intake/fax`
- Saves uploaded files to the `uploads/` folder
- Creates an `incoming_documents` database record

### OCR
- `POST /intake/documents/{document_id}/ocr`
- Uses a local OCR stub for development
- Stores OCR output in the document record

### Extraction
- `POST /intake/documents/{document_id}/extract`
- Extracts:
  - patient name
  - DOB
  - sex
  - collection date
  - reported date
  - lab result rows

### LOINC Mapping
- Maps known analytes to:
  - canonical test name
  - LOINC code

Current examples:
- Hemoglobin A1c -> 4548-4
- Potassium -> 2823-3
- Sodium -> 2951-2

### Validation
- Applies basic biologic range validation
- Marks results as:
  - `valid`
  - `needs_review`

### Parsed Data Persistence
- `POST /intake/documents/{document_id}/parse-and-save`
- Saves parsed data into:
  - `parsed_lab_panels`
  - `parsed_lab_results`

### Review Workflow
- `GET /intake/parsed-panels`
- `GET /intake/parsed-panels/{panel_id}`
- `PATCH /intake/parsed-panels/{panel_id}/review-status`

Allowed review statuses:
- `pending_review`
- `approved`
- `rejected`
- `needs_correction`

### Audit Logging
- `GET /intake/parsed-panels/{panel_id}/audit`
- Logs review actions with:
  - reviewer name
  - action
  - timestamp

### Patient Matching
- `POST /intake/parsed-panels/{panel_id}/match-patient`
- Uses a local patient matching stub
- Saves:
  - `patient_match_id`
  - `patient_match_confidence`

### Writeback
- `POST /intake/parsed-panels/{panel_id}/writeback`
- `GET /intake/parsed-panels/{panel_id}/writeback-events`

Current writeback behavior:
- supports stub mode for safe local testing
- records request payload
- records response payload
- records success and failure events
- blocks writeback unless:
  - panel is approved
  - patient is matched
  - all results are valid

## Current Safety Rules

Writeback is blocked unless:
- the parsed panel exists
- review status is `approved`
- patient match exists
- all lab results are `valid`

This keeps the system aligned with a safer clinical workflow rather than auto-posting data too early.

## Database Tables

Current tables include:
- `incoming_documents`
- `parsed_lab_panels`
- `parsed_lab_results`
- `review_audit`
- `writeback_events`

## What Is Stubbed Right Now

The following parts are intentionally stubbed for local development:

- OCR provider
  - currently local stub
  - planned replacement: AWS Textract or similar

- Patient matching
  - currently local stub
  - planned replacement: real Elation patient lookup

- EMR writeback
  - currently uses a safe Elation client stub mode
  - planned replacement: real Elation endpoint, auth, and payload schema

## What Still Needs To Be Done

- Replace OCR stub with real OCR provider
- Replace patient matching stub with real Elation patient search
- Replace writeback stub with real Elation API integration
- Add real sandbox testing against Elation
- Add reviewer UI frontend
- Add attachment/source PDF linkage if supported by Elation
- Add corrected result handling if supported by Elation

## Local Development

### Install

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt