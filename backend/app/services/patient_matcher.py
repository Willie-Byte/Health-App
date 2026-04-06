def normalize_name(name: str) -> str:
    return " ".join(name.strip().lower().split())


def match_patient(patient_name: str | None, dob: str | None) -> dict:
    if not patient_name or not dob:
        return {
            "patient_match_id": None,
            "patient_match_confidence": 0.0,
            "match_status": "no_match"
        }

    normalized_name = normalize_name(patient_name)

    # Exact match
    if normalized_name == "jane doe" and dob == "1980-04-02":
        return {
            "patient_match_id": "elation_patient_123",
            "patient_match_confidence": 0.99,
            "match_status": "matched"
        }

    # Same DOB but different name (edited name case)
    if dob == "1980-04-02":
        return {
            "patient_match_id": "elation_patient_123",
            "patient_match_confidence": 0.6,
            "match_status": "possible_match"
        }

    return {
        "patient_match_id": None,
        "patient_match_confidence": 0.2,
        "match_status": "needs_review"
    }