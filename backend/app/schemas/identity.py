from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Optional


class IdentityCreate(BaseModel):
    username: str = Field(..., min_length=1)
    email: Optional[EmailStr] = None
    role: str = Field(default="USER", min_length=1, max_length=64)
    mfa_enabled: bool = False
    privileged: bool = False
    associated_asset_id: Optional[str] = None


class IdentityResponse(IdentityCreate):
    id: str

    model_config = ConfigDict(from_attributes=True)
