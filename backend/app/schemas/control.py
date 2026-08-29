from pydantic import BaseModel, ConfigDict
from typing import Optional, List

class ControlCreate(BaseModel):
    name: str
    category: str = "GENERAL"
    cost_inr: float = 0.0
    efficacy: float = 0.5
    status: str = "PROPOSED"
    mitre_technique_ids: Optional[List[str]] = None

class ControlResponse(ControlCreate):
    id: str

    model_config = ConfigDict(from_attributes=True)
