from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List

CONTROL_CATEGORY_VALUES = {"GENERAL", "IAM", "EDR", "PATCHING", "CSPM", "DATABASE", "NETWORK", "BACKUP"}
CONTROL_STATUS_VALUES = {"PROPOSED", "IMPLEMENTED", "ACTIVE", "RETIRED"}


class ControlCreate(BaseModel):
    name: str = Field(..., min_length=1)
    category: str = Field(default="GENERAL", pattern="^(GENERAL|IAM|EDR|PATCHING|CSPM|DATABASE|NETWORK|BACKUP)$")
    cost_inr: float = Field(default=0.0, ge=0.0)
    efficacy: float = Field(default=0.5, ge=0.0, le=1.0)
    status: str = Field(default="PROPOSED", pattern="^(PROPOSED|IMPLEMENTED|ACTIVE|RETIRED)$")
    mitre_technique_ids: Optional[List[str]] = None


class ControlResponse(ControlCreate):
    id: str

    model_config = ConfigDict(from_attributes=True)
