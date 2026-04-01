import os
import json

MSG91_AUTH_KEY = os.getenv("MSG91_AUTH_KEY", "demo_key")
MSG91_SENDER_ID = "RSHILD"


async def send_sms(message: str, phone_numbers: list):
    """
    Send SMS via MSG91 (India) or Twilio.
    For demo, logs instead of sending real SMS.
    """
    print(f"[SMS] Sending to {len(phone_numbers)} recipients:")
    print(f"[SMS] Message: {message}")

    # Real implementation:
    # import httpx
    # payload = {
    #     "sender": MSG91_SENDER_ID,
    #     "route": "4",
    #     "country": "91",
    #     "sms": [{"message": message, "to": phone_numbers}]
    # }
    # async with httpx.AsyncClient() as client:
    #     resp = await client.post(
    #         "https://api.msg91.com/api/v5/flow/",
    #         json=payload,
    #         headers={"authkey": MSG91_AUTH_KEY}
    #     )
    #     return resp.json()

    return {"status": "queued", "count": len(phone_numbers), "demo_mode": True}


async def broadcast_village_sms(village_id: str, transaction: dict):
    """Broadcast fraud alert to all phones in a village"""
    amount = transaction.get("amount", 0)
    msg = (
        f"RuralShield Alert: Suspicious transaction of ₹{amount:.0f} detected "
        f"in your village. Contact your BC agent immediately. "
        f"ಜಾಗ್ರತೆ! ವಂಚನೆ ವ್ಯವಹಾರ ಪತ್ತೆಯಾಗಿದೆ."
    )
    # In production, fetch all phone numbers in village from PostgreSQL
    mock_phones = ["+919876543210", "+919876543211"]
    return await send_sms(msg, mock_phones)
