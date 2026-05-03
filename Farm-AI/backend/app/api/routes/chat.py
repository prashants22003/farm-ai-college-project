from fastapi import APIRouter, Depends

from backend.app.core.config import Settings, get_settings
from backend.app.models.schemas import ChatRequest, ChatResponse
from backend.app.services.chat_service import ChatService
from backend.app.storage.json_store import JsonStore

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
def chat(payload: ChatRequest, settings: Settings = Depends(get_settings)) -> ChatResponse:
    store = JsonStore(settings)
    service = ChatService(settings, store)
    return service.chat(
        session_id=payload.session_id,
        message=payload.message,
        page=payload.page,
        page_context=payload.page_context,
        farm_id=payload.farm_id,
        farm_scope=payload.farm_scope,
    )
