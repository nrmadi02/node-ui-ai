from fastapi import APIRouter, HTTPException
from models.schemas import GenerateRequest, GenerateResponse
from services.ai_service import call_ai

router = APIRouter()


@router.post("/generate", response_model=GenerateResponse)
async def generate(req: GenerateRequest):
    """
    Generate AI response based on model and content.

    Content items:
      - Text:  {"type": "text", "text": "..."}
      - Image: {"type": "image_url", "image_url": {"url": "data:image/..."}}
    """
    try:
        data = await call_ai(req.model, req.content)
        return GenerateResponse(
            result=data["result"],
            output_type=data.get("output_type", "text"),
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
