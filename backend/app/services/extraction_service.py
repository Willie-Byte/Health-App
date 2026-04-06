import re
from app.services.loinc_mapper import map_loinc
from app.services.validation_service import validate_lab_result


def extract_header_fields(ocr_text: str) -> dict:
    def find_match(pattern: str, text: str) -> str | None:
        match = re.search(pattern, text, re.IGNORECASE | re.MULTILINE)
        return match.group(1).strip() if match else None

    patient_name = find_match(r"Patient:\s*(.+)", ocr_text)
    dob = find_match(
        r"DOB:\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{2}/[0-9]{2}/[0-9]{4})",
        ocr_text,
    )
    sex = find_match(r"Sex:\s*([A-Za-z]+)", ocr_text)
    collection_date = find_match(
        r"Collection Date:\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{2}/[0-9]{2}/[0-9]{4})",
        ocr_text,
    )
    reported_date = find_match(
        r"Reported Date:\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{2}/[0-9]{2}/[0-9]{4})",
        ocr_text,
    )

    return {
        "patient_name": patient_name,
        "dob": dob,
        "sex": sex,
        "collection_date": collection_date,
        "reported_date": reported_date,
    }


def extract_lab_results(ocr_text: str) -> list[dict]:
    lines = [line.strip() for line in ocr_text.splitlines() if line.strip()]
    results = []
    current_result = None

    test_pattern = re.compile(
        r"^([A-Z0-9\s\-\(\)\/]+):\s*([0-9.]+)\s*([A-Za-z%\/0-9.\-]+)?$",
        re.IGNORECASE,
    )
    range_pattern = re.compile(r"^Reference Range:\s*(.+)$", re.IGNORECASE)
    flag_pattern = re.compile(r"^Flag:\s*(.+)$", re.IGNORECASE)

    skip_prefixes = [
        "Patient:",
        "DOB:",
        "Sex:",
        "Collection Date:",
        "Reported Date:",
        "QUEST DIAGNOSTICS",
    ]

    def finalize_result(result: dict | None):
        if not result:
            return
        result["validation_status"] = validate_lab_result(result)
        results.append(result)

    for line in lines:
        if any(line.startswith(prefix) for prefix in skip_prefixes):
            continue

        test_match = test_pattern.match(line)
        if test_match:
            finalize_result(current_result)

            raw_test_name = test_match.group(1).strip()
            loinc_info = map_loinc(raw_test_name)
            canonical_test_name = (
                loinc_info.get("canonical_test_name")
                or loinc_info.get("canonical")
                or raw_test_name
            )
            loinc_code = loinc_info.get("loinc_code") or loinc_info.get("loinc")

            current_result = {
                "raw_test_name": raw_test_name,
                "canonical_test_name": canonical_test_name,
                "loinc_code": loinc_code,
                "value": test_match.group(2).strip() if test_match.group(2) else None,
                "units": test_match.group(3).strip() if test_match.group(3) else None,
                "reference_range": None,
                "flag": None,
                "validation_status": None,
            }
            continue

        range_match = range_pattern.match(line)
        if range_match and current_result:
            current_result["reference_range"] = range_match.group(1).strip()
            continue

        flag_match = flag_pattern.match(line)
        if flag_match and current_result:
            current_result["flag"] = flag_match.group(1).strip()
            continue

    finalize_result(current_result)

    return results