import os
import json
import logging
from typing import List, Dict, Optional

MSG91_AUTH_KEY = os.getenv("MSG91_AUTH_KEY")
MSG91_SENDER_ID = "RSHILD"

logger = logging.getLogger(__name__)


async def send_sms(message: str, phone_numbers: List[str]) -> Dict:
    """
    Send SMS via MSG91 API to one or more phone numbers.
    
    Args:
        message: SMS message content
        phone_numbers: List of phone numbers (e.g., ["+919876543210"])
    
    Returns:
        Response from MSG91 API
    """
    # Validate API key
    if not MSG91_AUTH_KEY or MSG91_AUTH_KEY == "demo_key":
        logger.error("❌ MSG91_AUTH_KEY not set in .env file. SMS will not be sent.")
        return {"error": "MSG91_AUTH_KEY not configured", "sent": False}
    
    if not phone_numbers:
        logger.warning("⚠️ No phone numbers provided for SMS")
        return {"error": "No phone numbers", "sent": False}
    
    logger.info(f"📤 Sending SMS to {len(phone_numbers)} recipient(s)")
    logger.info(f"📝 Message: {message[:50]}...")
    
    import httpx
    
    payload = {
        "sender": MSG91_SENDER_ID,
        "route": "4",
        "country": "91",
        "sms": [{"message": message, "to": phone_numbers}]
    }
    
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                "https://api.msg91.com/api/v5/flow/",
                json=payload,
                headers={"authkey": MSG91_AUTH_KEY}
            )
            
            result = resp.json()
            
            if resp.status_code == 200:
                logger.info(f"✅ SMS sent successfully. Response: {result}")
            else:
                logger.error(f"❌ MSG91 API error ({resp.status_code}): {result}")
            
            return result
            
    except Exception as e:
        logger.error(f"❌ SMS sending failed: {str(e)}")
        return {"error": str(e), "sent": False}


async def send_fraud_alert(
    phone: str,
    amount: float,
    recipient: str,
    reason: str = "suspicious_activity"
) -> Dict:
    """
    Send individual fraud detection alert to a user.
    
    Args:
        phone: User's phone number
        amount: Transaction amount
        recipient: Recipient UPI ID
        reason: Reason for fraud detection (e.g., "new_payee", "high_amount")
    
    Returns:
        API response
    """
    message = (
        f"⚠️ RuralShield: Unusual ₹{amount:.0f} payment detected to {recipient}. "
        f"Reply YES to confirm or BLOCK to reject. {reason}"
    )
    
    logger.info(f"🚨 Fraud alert for {phone}: ₹{amount}")
    
    result = await send_sms(message, [phone])
    
    # Log attempt
    await log_sms_attempt(phone, message, "fraud_alert", result)
    
    return result


async def send_confirmation_alert(phone: str, status: str) -> Dict:
    """
    Send confirmation SMS to user about transaction status.
    
    Args:
        phone: User's phone number
        status: "confirmed", "rejected", or "cancelled"
    """
    messages = {
        "confirmed": f"✅ Transaction confirmed. Your payment has been processed.",
        "rejected": f"❌ Transaction rejected. Your account is safe.",
        "cancelled": f"⏹️ Transaction cancelled by system for security."
    }
    
    message = messages.get(status, "Your transaction status has been updated.")
    
    logger.info(f"📬 Sending {status} confirmation to {phone}")
    
    result = await send_sms(message, [phone])
    
    await log_sms_attempt(phone, message, "confirmation", result)
    
    return result


async def broadcast_village_sms(village_id: str, transaction: dict, db_session=None):
    """Broadcast fraud alert to all phones in a village"""
    amount = transaction.get("amount", 0)
    msg = (
        f"RuralShield Alert: Suspicious transaction of ₹{amount:.0f} detected "
        f"in your village. Contact your BC agent immediately. "
        f"ಜಾಗ್ರತೆ! ವಂಚನೆ ವ್ಯವಹಾರ ಪತ್ತೆಯಾಗಿದೆ."
    )
    
    # Fetch all phone numbers in village from PostgreSQL
    if not db_session:
        logger.error(f"❌ No database session provided. Cannot fetch village phones.")
        return {"error": "No database session provided"}
    
    try:
        from sqlalchemy import select
        from app.db.models import User  # Assuming you have a User model with village_id
        
        result = await db_session.execute(
            select(User.phone).where(User.village_id == village_id)
        )
        phone_numbers = [row[0] for row in result.fetchall()]
    except Exception as e:
        logger.error(f"❌ Error fetching village users: {str(e)}")
        return {"error": str(e)}
    
    if phone_numbers:
        logger.info(f"📢 Broadcasting to {len(phone_numbers)} users in village {village_id}")
        return await send_sms(msg, phone_numbers)
    else:
        logger.warning(f"⚠️ No phone numbers found for village {village_id}")
        return {"error": "No phones in village"}


async def log_sms_attempt(
    phone: str,
    message: str,
    sms_type: str,
    response: Dict,
    db_session=None
) -> bool:
    """
    Log SMS sending attempt to PostgreSQL for audit trail.
    
    Args:
        phone: Phone number
        message: SMS content
        sms_type: Type of SMS ("fraud_alert", "confirmation", "broadcast")
        response: Response from MSG91
        db_session: Database session for logging
    
    Returns:
        True if logged successfully, False otherwise
    """
    try:
        if db_session:
            from app.db.models import SMSLog
            
            sms_log = SMSLog(
                phone_number=phone,
                message=message,
                sms_type=sms_type,
                status="sent" if response.get("sent") is not False else "failed",
                gateway="msg91",
                response_code=response.get("status"),
                error_message=response.get("error")
            )
            
            db_session.add(sms_log)
            await db_session.flush()
            
            logger.debug(f"📋 SMS logged to database for {phone}")
            return True
        else:
            logger.debug(f"📝 SMS attempt to {phone}: {sms_type} (not logged to DB)")
            return True
            
    except Exception as e:
        logger.error(f"❌ Failed to log SMS attempt: {str(e)}")
        return False
