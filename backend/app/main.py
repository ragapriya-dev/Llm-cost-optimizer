"""Meterline LLM Cost Optimizer FastAPI application entrypoint."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.health import health_router
from app.config import get_settings
from app.core.errors import ErrorResponse, register_exception_handlers
from app.routers.api import router

MAX_REQUEST_BODY_BYTES = 262_144  # 256 KB hard payload cap

settings = get_settings()

app = FastAPI(
    title="Meterline LLM Cost Optimizer API",
    version="1.0.0",
    description="Deterministic LLM cost optimization engine, guarded AI intake, shareable reports, and dynamic OG images.",
    docs_url="/docs" if settings.environment != "production" else None,
    redoc_url=None,
)

register_exception_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


@app.middleware("http")
async def limit_body_size(request: Request, call_next):
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > MAX_REQUEST_BODY_BYTES:
                return JSONResponse(
                    status_code=413,
                    content=ErrorResponse(
                        error="payload_too_large",
                        detail="Request body exceeds the 256 KB limit.",
                        status_code=413,
                    ).model_dump(),
                )
        except ValueError:
            return JSONResponse(
                status_code=400,
                content=ErrorResponse(
                    error="invalid_content_length",
                    detail="Invalid Content-Length header.",
                    status_code=400,
                ).model_dump(),
            )
    return await call_next(request)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


app.include_router(health_router)
app.include_router(router)

