from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.router import router

@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.prepare()
    yield

app = FastAPI(title=settings.APP_NAME, version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.origins, allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])
app.include_router(router, prefix=settings.API_PREFIX)

@app.get("/")
def root():
    return {"service": settings.APP_NAME, "docs": "/docs"}
