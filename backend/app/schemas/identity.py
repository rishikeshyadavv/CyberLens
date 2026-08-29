from pydantic import BaseModel, ConfigDict
from typing import Optional

class IdentityCreate(BaseModel):
    username: str
    email: Optional[str] = None
    role: str = "USER"
    mfa_enabled: bool = False
    privileged: bool = False
    associated_asset_id: Optional[str] = None

class IdentityResponse(IdentityCreate):
    id: str

    model_config = ConfigDict(from_attributes=True)
