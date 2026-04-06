from pathlib import Path
import fitz  # PyMuPDF


def run_local_ocr(file_path: str) -> str:
    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(f"File not found: {file_path}")

    suffix = path.suffix.lower()

    # Text files
    if suffix in [".txt", ".csv", ".md"]:
        return path.read_text(encoding="utf-8")

    # ✅ REAL PDF TEXT EXTRACTION
    if suffix == ".pdf":
        try:
            doc = fitz.open(file_path)
            text = ""

            for page in doc:
                text += page.get_text()

            doc.close()

            if not text.strip():
                return "PDF has no extractable text (likely scanned image)."

            return text

        except Exception as e:
            return f"PDF extraction failed: {str(e)}"

    # ODT fallback
    if suffix == ".odt":
        return "ODT file uploaded. Real OCR/parser integration will be added later."

    return "Unsupported file type for local OCR stub."