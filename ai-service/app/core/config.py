from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    APP_NAME: str = "ERCIP AI Intelligence Service"
    APP_ENV: str = "development"
    API_PREFIX: str = "/api/v1"
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"
    DATA_DIR: str = "./data"
    UPLOAD_DIR: str = "./data/uploads"
    VECTOR_DIR: str = "./data/vector_store"
    MODEL_DIR: str = "./artifacts/models"
    MAX_UPLOAD_MB: int = 20
    CHUNK_SIZE: int = 900
    CHUNK_OVERLAP: int = 140
    RAG_TOP_K: int = 5
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    LLM_BASE_URL: str = ""
    LLM_API_KEY: str = ""
    LLM_MODEL: str = ""
    LLM_TIMEOUT_SECONDS: int = 45
    INTERNAL_API_KEY: str
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    @property
    def origins(self): return [x.strip() for x in self.CORS_ORIGINS.split(",") if x.strip()]
    def prepare(self):
        for p in [self.DATA_DIR, self.UPLOAD_DIR, self.VECTOR_DIR, self.MODEL_DIR]:
            Path(p).mkdir(parents=True, exist_ok=True)

settings = Settings()
