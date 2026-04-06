LOINC_ALIAS_TABLE = {
    "HEMOGLOBIN A1C": {
        "canonical_test_name": "Hemoglobin A1c",
        "loinc_code": "4548-4"
    },
    "A1C": {
        "canonical_test_name": "Hemoglobin A1c",
        "loinc_code": "4548-4"
    },
    "POTASSIUM": {
        "canonical_test_name": "Potassium",
        "loinc_code": "2823-3"
    },
    "K": {
        "canonical_test_name": "Potassium",
        "loinc_code": "2823-3"
    },
    "SODIUM": {
        "canonical_test_name": "Sodium",
        "loinc_code": "2951-2"
    },
    "NA": {
        "canonical_test_name": "Sodium",
        "loinc_code": "2951-2"
    }
}


def map_loinc(raw_test_name: str) -> dict:
    normalized_name = raw_test_name.strip().upper()

    match = LOINC_ALIAS_TABLE.get(normalized_name)

    if match:
        return match

    return {
        "canonical_test_name": raw_test_name.title(),
        "loinc_code": None
    }