from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.api.router import api_router
from app.core.config import settings
from app.core.db import init_db
from app.core.exception_handlers import register_exception_handlers
from app.core.logger import get_logger

logger = get_logger(__name__)


def create_app() -> FastAPI:
    app = FastAPI(title=settings.app_name, debug=settings.app_debug)
    static_dir = Path(__file__).resolve().parent / "static"
    static_dir.mkdir(parents=True, exist_ok=True)

    register_exception_handlers(app)
    app.include_router(api_router)
    app.mount("/static", StaticFiles(directory=static_dir), name="static")

    @app.on_event("startup")
    def on_startup() -> None:
        logger.info("Starting app in env=%s", settings.app_env)
        logger.info("Database url=%s", settings.database_url)
        logger.info(
            "AI settings loaded enabled=%s provider=%s model=%s base_url=%s api_key_present=%s",
            settings.ai_enabled,
            settings.ai_provider,
            settings.ai_model,
            settings.ai_base_url,
            bool(settings.ai_api_key),
        )

        should_init_db = settings.app_init_db_on_startup or settings.database_url.startswith("sqlite")
        if should_init_db:
            logger.info("Initializing database tables on startup")
            init_db()

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.app_host,
        port=settings.app_port,
        reload=settings.app_debug,
    )
