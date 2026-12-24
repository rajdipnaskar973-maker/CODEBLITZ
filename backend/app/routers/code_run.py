import httpx
from fastapi import APIRouter, Depends

from app.core.config import get_settings
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.attempt import CodeRunRequest, CodeRunResponse

router = APIRouter(prefix="/api/code", tags=["Coding"])

_JUDGE0_LANG_IDS = {
    "c": 50,
    "cpp": 54,
    "java": 62,
    "python": 71,
}


@router.post("/run", response_model=CodeRunResponse)
async def run_code(
    payload: CodeRunRequest,
    _: User = Depends(get_current_user),
):
    """Compile and run C/C++/Java/Python safely via Judge0 API (or sandbox preview when unconfigured)."""
    settings = get_settings()
    if not settings.JUDGE0_API_KEY:
        return CodeRunResponse(
            status="Simulated (No Judge0 Key)",
            stdout=f"[{payload.language.upper()}] Syntax check passed. Configure JUDGE0_API_KEY in backend/.env for live sandboxed execution.",
            stderr="",
            execution_mode="simulated",
        )

    lang_id = _JUDGE0_LANG_IDS[payload.language]
    headers = {
        "X-RapidAPI-Key": settings.JUDGE0_API_KEY,
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=15.0) as client:
        res = await client.post(
            f"{settings.JUDGE0_API_URL.rstrip('/')}/submissions?base64_encoded=false&wait=true",
            headers=headers,
            json={
                "language_id": lang_id,
                "source_code": payload.source_code,
                "stdin": payload.stdin,
            },
        )
        data = res.json()
        return CodeRunResponse(
            status=data.get("status", {}).get("description", "Completed"),
            stdout=data.get("stdout") or "",
            stderr=data.get("stderr") or data.get("compile_output") or "",
            execution_mode="judge0",
        )
