from pydantic import BaseModel
from datetime import datetime

class DMCARequest(BaseModel):
    detection_id: str

class DMCAResponse(BaseModel):
    detection_id: str
    dmca_letter: str
    generated_at: datetime
