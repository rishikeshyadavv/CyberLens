from sqlalchemy import Column, String, Text
from app.database import Base

class AttackTechnique(Base):
    __tablename__ = "attack_techniques"

    technique_id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    tactic = Column(String, nullable=False)
    description = Column(Text, nullable=True)
