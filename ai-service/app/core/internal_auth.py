
import secrets

from fastapi import Header, HTTPException
from app.core.config import settings


def verify_internal_api_key(
    x_internal_api_key: str = Header(default="")
):
    expected_key = settings.INTERNAL_API_KEY or ""
    received_key = x_internal_api_key or ""

    is_valid = (
        bool(expected_key)
        and secrets.compare_digest(received_key, expected_key)
    )

    print(
        "Internal auth debug:",
        {
            "received_header": bool(received_key),
            "received_length": len(received_key),
            "expected_length": len(expected_key),
            "credentials_match": is_valid
        }
    )

    if not is_valid:
        raise HTTPException(
            status_code=401,
            detail="Invalid internal service credentials"
        )
