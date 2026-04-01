from fastapi import APIRouter, Response
from pydantic import BaseModel
from typing import Optional
import json
from datetime import datetime
from app.db.redis_cache import redis_client

router = APIRouter()

# Mock model versions
MODEL_VERSIONS = {
    "1.0.0": {"size_kb": 800, "accuracy": 0.78, "released": "2026-03-01"},
    "1.1.0": {"size_kb": 50,  "accuracy": 0.85, "released": "2026-03-15", "is_delta": True},
    "1.2.0": {"size_kb": 50,  "accuracy": 0.91, "released": "2026-04-01", "is_delta": True},
}
CURRENT_VERSION = "1.2.0"


@router.get("/model")
async def sync_model(version: str = "1.0.0"):
    """Download TFLite model delta patch (~50KB for updates)"""
    if version == CURRENT_VERSION:
        return {"up_to_date": True, "version": CURRENT_VERSION}

    # In production, serve actual bsdiff binary patch
    patch_info = {
        "current_version":  CURRENT_VERSION,
        "from_version":     version,
        "patch_size_kb":    50,
        "is_delta":         True,
        "compression":      "bsdiff",
        "download_url":     f"/sync/model/download?from={version}&to={CURRENT_VERSION}",
        "checksum_sha256":  "abc123def456...",
        "accuracy_gain":    f"{MODEL_VERSIONS.get(version, {}).get('accuracy', 0.78):.0%} → {MODEL_VERSIONS[CURRENT_VERSION]['accuracy']:.0%}",
        "features":         [
            "Improved SIM-swap detection",
            "Karnataka district-specific patterns",
            "Lower false-positive rate for market days",
        ]
    }
    return patch_info


@router.get("/model/download")
async def download_model_patch(from_version: str = "1.0.0", to_version: str = CURRENT_VERSION):
    """Download the actual binary delta patch"""
    # In production, send real bsdiff binary. For demo, send JSON mock.
    content = json.dumps({
        "mock": True,
        "note": "In production this is a binary bsdiff patch, ~50KB",
        "from": from_version,
        "to":   to_version,
    }).encode()
    return Response(
        content=content,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f"attachment; filename=model_patch_{from_version}_to_{to_version}.bin"}
    )


@router.get("/threat-patterns")
async def sync_threat_patterns(last_sync: str = None, district: str = None):
    """Get new/updated fraud patterns since last sync (2G-optimized)"""
    patterns = [
        {
            "id":           "tp1",
            "pattern_type": "upi_mule",
            "district":     "Tumkur",
            "severity":     8,
            "pattern_data": {
                "indicators": ["new_payee", "round_amount", "multiple_tx_1hr"],
                "blocklist_upi": ["mule@paytm"],
            },
            "expires_at":   "2026-05-01T00:00:00Z",
            "created_at":   "2026-04-01T00:00:00Z",
        },
        {
            "id":           "tp2",
            "pattern_type": "sim_swap",
            "district":     None,
            "severity":     9,
            "pattern_data": {
                "indicators": ["new_device", "multiple_failed_auth", "high_amount_new_sim"],
            },
            "expires_at":   "2026-05-01T00:00:00Z",
            "created_at":   "2026-03-28T00:00:00Z",
        },
        {
            "id":           "tp3",
            "pattern_type": "fake_qr",
            "district":     "Kolar",
            "severity":     7,
            "pattern_data": {
                "indicators": ["qr_amount_mismatch", "unknown_merchant_id"],
            },
            "expires_at":   "2026-04-15T00:00:00Z",
            "created_at":   "2026-03-30T00:00:00Z",
        },
    ]

    # Filter by last_sync timestamp
    if last_sync:
        try:
            sync_dt = datetime.fromisoformat(last_sync.replace("Z", "+00:00"))
            patterns = [p for p in patterns if datetime.fromisoformat(p["created_at"]) > sync_dt.replace(tzinfo=None)]
        except Exception:
            pass

    # Filter by district
    if district:
        patterns = [p for p in patterns if not p["district"] or p["district"] == district]

    total_bytes = len(json.dumps(patterns).encode())
    return {
        "patterns":      patterns,
        "count":         len(patterns),
        "total_bytes":   total_bytes,
        "synced_at":     datetime.utcnow().isoformat(),
        "next_sync_in":  604800,  # 7 days (weekly sync)
    }
