"""Dashboard API models."""
from pydantic import BaseModel
from typing import Literal, Optional


class ServiceStatus(BaseModel):
    """Individual service status."""
    name: str
    status: Literal["healthy", "degraded", "down"]
    message: Optional[str] = None


class SystemStatusResponse(BaseModel):
    """System status overview."""
    overall: Literal["healthy", "degraded", "down"]
    services: list[ServiceStatus]


class ActivityItem(BaseModel):
    """Recent activity item."""
    id: str
    type: Literal["chat", "search", "document_upload", "agent_created", "error"]
    title: str
    description: str
    timestamp: str
    user_id: Optional[str] = None


class ActivitiesResponse(BaseModel):
    """Recent activities response."""
    activities: list[ActivityItem]
