from fastapi import APIRouter, Depends, HTTPException, Header
from pydantic import BaseModel
from typing import Optional
import jwt
import json
import hashlib
from datetime import datetime
from app.db.redis_cache import redis_client

router = APIRouter()
SECRET_KEY = "ruralshield-secret-key-change-in-production"
ALGORITHM = "HS256"

# Mock BC agents (in production, store in PostgreSQL villages table)
MOCK_BC_AGENTS = [
    {"id": "agent1", "phone": "+919876543210", "name": "Ramesh Kumar", "village": "Tumkur", "lat": 13.34, "lng": 77.10, "online": True,  "last_seen": "2026-04-01T13:00:00Z"},
    {"id": "agent2", "phone": "+919876543211", "name": "Lakshmi Devi", "village": "Kolar",  "lat": 13.13, "lng": 78.13, "online": True,  "last_seen": "2026-04-01T12:55:00Z"},
    {"id": "agent3", "phone": "+919876543212", "name": "Suresh Reddy", "village": "Hassan", "lat": 13.00, "lng": 76.10, "online": False, "last_seen": "2026-04-01T11:30:00Z"},
    {"id": "agent4", "phone": "+919876543213", "name": "Anitha Gowda", "village": "Mysuru", "lat": 12.30, "lng": 76.66, "online": True,  "last_seen": "2026-04-01T13:10:00Z"},
]


def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization.split(" ")[1]
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")


class ApprovalRequest(BaseModel):
    transaction_id: str
    user_id: str
    amount: float
    payee_upi: str
    village_id: Optional[str] = None


class AgentResponseRequest(BaseModel):
    request_id: str
    decision: str   # 'approve' | 'decline'
    agent_token: str


@router.post("/approval-request")
async def request_approval(req: ApprovalRequest, user=Depends(get_current_user)):
    """Request BC agent approval for a high-risk transaction"""
    # Find nearest online BC agent
    online_agents = [a for a in MOCK_BC_AGENTS if a["online"]]
    if not online_agents:
        raise HTTPException(status_code=503, detail="No BC agents currently available")

    agent = online_agents[0]  # In production: nearest by haversine distance

    request_id = hashlib.md5(f"{req.transaction_id}{datetime.utcnow()}".encode()).hexdigest()
    approval_req = {
        "request_id":     request_id,
        "transaction_id": req.transaction_id,
        "user_id":        req.user_id,
        "amount":         req.amount,
        "payee_upi":      req.payee_upi,
        "agent_id":       agent["id"],
        "agent_phone":    agent["phone"],
        "agent_name":     agent["name"],
        "status":         "pending",
        "created_at":     datetime.utcnow().isoformat(),
        "expires_in":     120,  # 2 minutes
    }

    await redis_client.setex(
        f"approval:{request_id}",
        120,
        json.dumps(approval_req)
    )

    # Alert agent's notification queue
    await redis_client.lpush(f"agent_queue:{agent['id']}", json.dumps(approval_req))

    return {
        "request_id":  request_id,
        "agent_id":    agent["id"],
        "agent_phone": agent["phone"],
        "agent_name":  agent["name"],
        "expires_in":  120,
        "message":     f"Approval request sent to BC agent {agent['name']} in {agent['village']}",
    }


@router.post("/respond")
async def agent_respond(req: AgentResponseRequest):
    """BC agent approves or declines a transaction"""
    if req.decision not in ("approve", "decline"):
        raise HTTPException(status_code=400, detail="Decision must be 'approve' or 'decline'")

    raw = await redis_client.get(f"approval:{req.request_id}")
    if not raw:
        raise HTTPException(status_code=404, detail="Approval request not found or expired")

    approval = json.loads(raw)
    approval["status"]      = req.decision
    approval["decided_at"]  = datetime.utcnow().isoformat()

    await redis_client.set(f"approval:{req.request_id}", json.dumps(approval))

    # Update transaction status in user alert queue
    status_msg = json.dumps({
        "request_id":      req.request_id,
        "transaction_id":  approval["transaction_id"],
        "decision":        req.decision,
        "agent_name":      approval["agent_name"],
        "decided_at":      approval["decided_at"],
    })
    await redis_client.lpush(f"tx_status:{approval['user_id']}", status_msg)

    return {"transaction_status": req.decision, "request_id": req.request_id}


@router.get("/status")
async def agent_status(village_id: str = None):
    """Get BC agent online status for a village"""
    agents = MOCK_BC_AGENTS
    if village_id:
        agents = [a for a in agents if a.get("village_id") == village_id]

    return {
        "agents":       agents,
        "online_count": sum(1 for a in agents if a["online"]),
        "total_count":  len(agents),
    }


@router.get("/queue/{agent_id}")
async def get_agent_queue(agent_id: str):
    """Get pending approval requests for a BC agent"""
    raw = await redis_client.lrange(f"agent_queue:{agent_id}", 0, 19)
    requests = [json.loads(r) for r in raw]
    return {"pending_requests": requests, "count": len(requests)}
