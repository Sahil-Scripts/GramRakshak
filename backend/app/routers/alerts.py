from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import json
import asyncio
from datetime import datetime
from app.db.redis_cache import redis_client
from app.services.sms_service import send_sms

router = APIRouter()

# Connected WebSocket clients for live dashboard feed
connected_clients: List[WebSocket] = []


class BroadcastRequest(BaseModel):
    village_ids: Optional[List[str]] = None  # None = broadcast to all
    message: str
    alert_type: str = "general"   # general | fraud | emergency
    district: Optional[str] = None


@router.websocket("/ws/feed")
async def websocket_feed(websocket: WebSocket):
    """Real-time WebSocket alert feed for admin dashboard"""
    await websocket.accept()
    connected_clients.append(websocket)
    try:
        # Send last 10 alerts on connect
        raw_alerts = await redis_client.lrange("global_alerts", 0, 9)
        recent = [json.loads(r) for r in raw_alerts]
        await websocket.send_json({"type": "history", "alerts": recent})

        # Stream new alerts
        while True:
            await asyncio.sleep(2)
            # Check for new alerts in Redis
            new_raw = await redis_client.lrange("global_alerts", 0, 0)
            if new_raw:
                alert = json.loads(new_raw[0])
                await websocket.send_json({"type": "new_alert", "alert": alert})
    except WebSocketDisconnect:
        connected_clients.remove(websocket)


@router.websocket("/ws/risk-feed")
async def risk_feed(websocket: WebSocket):
    """Real-time village risk score feed for Leaflet heat map"""
    await websocket.accept()
    try:
        while True:
            # Send mock Karnataka village risk data every 5 seconds
            villages = [
                {"lat": 13.34, "lng": 77.10, "name": "Tumkur",       "risk_score": 0.72, "district": "Tumkur"},
                {"lat": 13.13, "lng": 78.13, "name": "Kolar",        "risk_score": 0.45, "district": "Kolar"},
                {"lat": 13.00, "lng": 76.10, "name": "Hassan",       "risk_score": 0.30, "district": "Hassan"},
                {"lat": 12.30, "lng": 76.66, "name": "Mysuru",       "risk_score": 0.55, "district": "Mysuru"},
                {"lat": 14.46, "lng": 75.92, "name": "Shivamogga",   "risk_score": 0.65, "district": "Shivamogga"},
                {"lat": 15.35, "lng": 75.12, "name": "Dharwad",      "risk_score": 0.40, "district": "Dharwad"},
                {"lat": 12.86, "lng": 74.84, "name": "Mangaluru",    "risk_score": 0.25, "district": "Dakshina Kannada"},
                {"lat": 15.85, "lng": 74.50, "name": "Belagavi",     "risk_score": 0.60, "district": "Belagavi"},
                {"lat": 16.20, "lng": 77.36, "name": "Raichur",      "risk_score": 0.80, "district": "Raichur"},
                {"lat": 17.34, "lng": 76.82, "name": "Bidar",        "risk_score": 0.70, "district": "Bidar"},
                {"lat": 14.99, "lng": 76.39, "name": "Ballari",      "risk_score": 0.85, "district": "Ballari"},
                {"lat": 12.97, "lng": 77.59, "name": "Bengaluru",    "risk_score": 0.50, "district": "Bengaluru Urban"},
            ]
            await websocket.send_json(villages)
            await asyncio.sleep(5)
    except WebSocketDisconnect:
        pass


@router.post("/broadcast")
async def broadcast_alert(req: BroadcastRequest):
    """Broadcast SMS alert to village network via MSG91/Twilio"""
    alert = {
        "id":         f"alert_{datetime.utcnow().timestamp()}",
        "message":    req.message,
        "alert_type": req.alert_type,
        "district":   req.district,
        "sent_at":    datetime.utcnow().isoformat(),
        "recipients": req.village_ids or ["ALL"],
    }

    # Queue SMS
    await redis_client.lpush("sms_queue", json.dumps(alert))

    # Push to WebSocket clients
    for client in connected_clients.copy():
        try:
            await client.send_json({"type": "broadcast", "alert": alert})
        except Exception:
            connected_clients.remove(client)

    # In production, actually send via MSG91
    sms_count = len(req.village_ids) if req.village_ids else 1000
    # await send_sms(req.message, req.village_ids)

    return {
        "alert_id":    alert["id"],
        "sent_to":     sms_count,
        "queued":      True,
        "alert_type":  req.alert_type,
    }


@router.get("/recent")
async def get_recent_alerts(limit: int = 20):
    """Get recent fraud alerts for dashboard"""
    raw = await redis_client.lrange("global_alerts", 0, limit - 1)
    alerts = [json.loads(r) for r in raw]
    return {"alerts": alerts, "count": len(alerts)}
