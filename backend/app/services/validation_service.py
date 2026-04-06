def validate_lab_result(result: dict) -> str:
    # Must have LOINC
    if not result.get("loinc_code"):
        return "needs_review"

    try:
        value = float(result["value"]) if result.get("value") is not None else None
    except (ValueError, TypeError):
        return "needs_review"

    if value is None:
        return "needs_review"

    raw_name = result.get("raw_test_name", "").strip().upper()
    ref_range = result.get("reference_range")
    flag = (result.get("flag") or result.get("abnormal_flag") or "").upper()

    # ------------------------------
    # 1. Biological sanity checks
    # ------------------------------
    if raw_name == "HEMOGLOBIN A1C":
        if value < 2 or value > 20:
            return "needs_review"

    elif raw_name == "POTASSIUM":
        if value < 1.5 or value > 8:
            return "needs_review"

    elif raw_name == "SODIUM":
        if value < 100 or value > 180:
            return "needs_review"

    # ------------------------------
    # 2. Reference range logic
    # ------------------------------
    if ref_range:
        try:
            parts = ref_range.replace(" ", "").split("-")
            if len(parts) == 2:
                low = float(parts[0])
                high = float(parts[1])

                # Normal case
                if low <= value <= high:
                    return "valid"

                # Slight abnormal (like A1C 6.1 vs 5.6)
                if abs(value - low) <= 5 or abs(value - high) <= 5:
                    return "valid"

                return "needs_review"
        except Exception:
            return "needs_review"

    # ------------------------------
    # 3. Flag fallback
    # ------------------------------
    if flag in ["H", "L"]:
        # Abnormal but acceptable → still valid
        return "valid"

    # Default safe case
    return "valid"