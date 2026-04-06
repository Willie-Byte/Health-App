import json
import httpx

from app.core.config import settings


def build_lab_results_payload(panel, results) -> dict:
    return {
        "patient_id": panel.patient_match_id,
        "collection_date": panel.collection_date,
        "reported_date": panel.reported_date,
        "results": [
            {
                "raw_test_name": result.raw_test_name,
                "canonical_test_name": result.canonical_test_name,
                "loinc_code": result.loinc_code,
                "value": result.value,
                "units": result.units,
                "reference_range": result.reference_range,
                "abnormal_flag": result.abnormal_flag,
            }
            for result in results
        ]
    }


def send_lab_results_to_elation(panel, results) -> dict:
    request_payload = build_lab_results_payload(panel, results)

    if settings.elation_use_stub:
        fake_response = {
            "success": True,
            "elation_result_id_or_batch_id": "fake_batch_001",
            "message": "Stub writeback successful"
        }

        return {
            "request_payload": json.dumps(request_payload),
            "response_payload": json.dumps(fake_response),
            "elation_result_id_or_batch_id": fake_response["elation_result_id_or_batch_id"],
            "status": "success"
        }

    if not settings.elation_base_url:
        raise ValueError("ELATION_BASE_URL is not configured")

    if not settings.elation_lab_results_endpoint:
        raise ValueError("ELATION_LAB_RESULTS_ENDPOINT is not configured")

    if not settings.elation_api_key:
        raise ValueError("ELATION_API_KEY is not configured")

    url = f"{settings.elation_base_url.rstrip('/')}/{settings.elation_lab_results_endpoint.lstrip('/')}"

    headers = {
        "Authorization": f"Bearer {settings.elation_api_key}",
        "Content-Type": "application/json"
    }

    with httpx.Client(timeout=30.0) as client:
        response = client.post(url, json=request_payload, headers=headers)

    response_text = response.text

    try:
        response_json = response.json()
    except Exception:
        response_json = {"raw_response": response_text}

    if response.is_success:
        return {
            "request_payload": json.dumps(request_payload),
            "response_payload": json.dumps(response_json),
            "elation_result_id_or_batch_id": response_json.get("id") or response_json.get("batch_id"),
            "status": "success"
        }

    return {
        "request_payload": json.dumps(request_payload),
        "response_payload": json.dumps(response_json),
        "elation_result_id_or_batch_id": None,
        "status": "failed"
    }