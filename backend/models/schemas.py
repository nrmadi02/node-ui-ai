from pydantic import BaseModel
from typing import List, Dict, Any


class GenerateRequest(BaseModel):
    model: str
    content: List[Dict[str, Any]]


class GenerateResponse(BaseModel):
    result: str
    output_type: str = "text"  # "text" | "image" | "video"
