from pydantic import BaseModel, ConfigDict, model_validator
from typing import Optional

class AssetBase(BaseModel):
    name: str
    asset_type: str = "SERVER"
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
    def handle_missing_criticality(cls, data: any) -> any:
        if isinstance(data, dict):
            criticality = data.get("criticality")
            if not criticality or str(criticality).strip() == "":
                data["criticality"] = "HIGH"
                data["flagged_for_review"] = True
                data["review_reason"] = "Missing criticality rating; defaulted to HIGH risk by conservative policy"
        return data

class AssetResponse(AssetBase):
    id: str
    criticality: str
    flagged_for_review: bool
    review_reason: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
