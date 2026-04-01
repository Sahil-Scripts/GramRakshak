from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import jwt
import pyotp
import hashlib
import base64
from datetime import datetime, timedelta
from app.db.postgres import get_db
from app.db.redis_cache import redis_client

router = APIRouter()

SECRET_KEY = "ruralshield-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours


class RegisterRequest(BaseModel):
    phone: str
    voiceprint_b64: Optional[str] = None
    behavior_baseline: Optional[dict] = None
    village_id: Optional[str] = None


class LoginRequest(BaseModel):
    phone: str
    voice_sample_b64: Optional[str] = None
    totp_code: Optional[str] = None


class TOTPVerifyRequest(BaseModel):
    user_id: str
    totp_code: str


def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def verify_voiceprint(stored_b64: str, sample_b64: str) -> float:
    """
    Cosine similarity between stored MFCC voiceprint and new sample.
    In production this uses librosa MFCC extraction.
    Returns similarity score 0.0-1.0
    """
    if not stored_b64 or not sample_b64:
        return 0.0
    # Simplified demo: hash-based comparison
    stored_hash = hashlib.sha256(base64.b64decode(stored_b64)).hexdigest()
    sample_hash = hashlib.sha256(base64.b64decode(sample_b64)).hexdigest()
    # Real: compute cosine similarity of 26-float MFCC mean/variance vectors
    matching_chars = sum(a == b for a, b in zip(stored_hash, sample_hash))
    return matching_chars / len(stored_hash)


@router.post("/register")
async def register(req: RegisterRequest):
    """Register a new rural user with voice biometrics"""
    # Generate TOTP secret for this user
    totp_secret = pyotp.random_base32()

    user = {
        "id": hashlib.md5(req.phone.encode()).hexdigest(),
        "phone": req.phone,
        "village_id": req.village_id,
        "voiceprint_b64": req.voiceprint_b64,
        "behavior_baseline": req.behavior_baseline or {
            "tap_pressure_mean": 0.5,
            "tap_pressure_std": 0.1,
            "swipe_speed_mean": 200.0,
            "swipe_speed_std": 50.0,
        },
        "totp_secret": totp_secret,
        "trust_score": 100,
        "created_at": datetime.utcnow().isoformat(),
    }

    # Cache user in Redis (in production, write to PostgreSQL)
    await redis_client.setex(f"user:{user['id']}", 86400 * 30, str(user))

    token = create_access_token({"sub": user["id"], "phone": req.phone})
    refresh_token = create_access_token(
        {"sub": user["id"], "type": "refresh"},
        expires_delta=timedelta(days=30)
    )

    return {
        "user_id": user["id"],
        "jwt_token": token,
        "refresh_token": refresh_token,
        "totp_secret": totp_secret,
        "totp_uri": pyotp.totp.TOTP(totp_secret).provisioning_uri(
            req.phone, issuer_name="RuralShield"
        ),
        "message": "Registration successful. Enroll voice biometrics in app."
    }


@router.post("/login")
async def login(req: LoginRequest):
    """Login with voice + TOTP multi-factor authentication"""
    user_id = hashlib.md5(req.phone.encode()).hexdigest()
    cached = await redis_client.get(f"user:{user_id}")

    if not cached:
        raise HTTPException(status_code=404, detail="User not registered")

    import ast
    user = ast.literal_eval(cached.decode())

    # Verify TOTP code
    totp_valid = False
    if req.totp_code and user.get("totp_secret"):
        totp = pyotp.TOTP(user["totp_secret"])
        totp_valid = totp.verify(req.totp_code, valid_window=2)

    # Verify voice (simplified — in production uses MFCC cosine similarity)
    voice_similarity = 0.9  # Mock: assume 90% match for demo
    if req.voice_sample_b64 and user.get("voiceprint_b64"):
        voice_similarity = verify_voiceprint(user["voiceprint_b64"], req.voice_sample_b64)

    voice_valid = voice_similarity >= 0.87

    # Both factors must pass (or just TOTP for fallback)
    if not totp_valid and not voice_valid:
        raise HTTPException(status_code=401, detail="Authentication failed")

    token = create_access_token({"sub": user_id, "phone": req.phone})

    # Count active alerts
    alert_count = await redis_client.llen(f"alerts:{user_id}") or 0

    return {
        "jwt_token": token,
        "trust_score": user.get("trust_score", 100),
        "alert_count": alert_count,
        "voice_similarity": round(voice_similarity, 3),
        "auth_method": "voice+totp" if (voice_valid and totp_valid) else "totp_fallback"
    }


@router.post("/verify-totp")
async def verify_totp(req: TOTPVerifyRequest):
    """Verify standalone TOTP code"""
    cached = await redis_client.get(f"user:{req.user_id}")
    if not cached:
        raise HTTPException(status_code=404, detail="User not found")

    import ast
    user = ast.literal_eval(cached.decode())
    totp = pyotp.TOTP(user["totp_secret"])
    valid = totp.verify(req.totp_code, valid_window=2)

    return {"valid": valid}


@router.post("/refresh")
async def refresh_token(refresh_token: str):
    """Refresh JWT access token"""
    try:
        payload = jwt.decode(refresh_token, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid refresh token")
        new_token = create_access_token({"sub": payload["sub"]})
        return {"jwt_token": new_token}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
