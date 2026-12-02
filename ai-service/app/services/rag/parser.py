
from pathlib import Path
import csv
from io import StringIO


def parse_file(path: Path):
    ext = path.suffix.lower()

    if ext in {".txt", ".md"}:
        return path.read_text(encoding="utf-8", errors="ignore")

    if ext == ".pdf":
        from pypdf import PdfReader

        return "\n".join(
            page.extract_text() or ""
            for page in PdfReader(str(path)).pages
        )

    if ext == ".docx":
        from docx import Document

        return "\n".join(
            paragraph.text
            for paragraph in Document(str(path)).paragraphs
        )

    if ext == ".xlsx":
        from openpyxl import load_workbook

        workbook = load_workbook(
            filename=path,
            read_only=True,
            data_only=True
        )

        try:
            sheets = []

            for sheet in workbook.worksheets:
                rows = []

                for row in sheet.iter_rows(values_only=True):
                    values = [
                        str(value).strip()
                        for value in row
                        if value is not None and str(value).strip()
                    ]

                    if values:
                        rows.append(" | ".join(values))

                if rows:
                    sheets.append(
                        f"Sheet: {sheet.title}\n" + "\n".join(rows)
                    )

            return "\n\n".join(sheets)

        finally:
            workbook.close()

    if ext == ".csv":
        rows = csv.reader(
            StringIO(path.read_text(encoding="utf-8", errors="ignore"))
        )

        return "\n".join(
            " | ".join(row)
            for row in rows
        )

    raise ValueError(f"Unsupported file type: {ext}")
