from pydantic import BaseModel, ConfigDict, Field, model_validator
from typing import Any, Optional

ASSET_TYPE_VALUES = "^(SERVER|DATABASE|CLOUD_RESOURCE|ENDPOINT|IDENTITY_PROVIDER|NETWORK_DEVICE)$"
CRITICALITY_VALUES = "^(CRITICAL|HIGH|MEDIUM|LOW)$"


class AssetBase(BaseModel):
    name: str = Field(..., min_length=1)
    asset_type: str = Field(default="SERVER", pattern=ASSET_TYPE_VALUES)
    criticality: Optional[str] = None
    owner: Optional[str] = None
    ip_address: Optional[str] = None
    hostname: Optional[str] = None
    cloud_id: Optional[str] = None


class AssetCreate(AssetBase):
    flagged_for_review: bool = False
    review_reason: Optional[str] = None

    @model_validator(mode="before")
    @classmethod
    def handle_missing_criticality(cls, data: Any) -> Any:
        if isinstance(data, dict):
            criticality = data.get("criticality")
            if not criticality or str(criticality).strip() == "":
                data["criticality"] = "HIGH"
                data["flagged_for_review"] = True
                data["review_reason"] = "Missing criticality rating; defaulted to HIGH risk by conservative policy"
        return data


class AssetResponse(AssetBase):
    id: str
    criticality: str = Field(pattern=CRITICALITY_VALUES)
    flagged_for_review: bool
    review_reason: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
