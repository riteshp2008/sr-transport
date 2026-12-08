from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "FleetFlow API"
    environment: str = "development"
    database_url: str = "postgresql+psycopg://fleetflow:fleetflow@localhost:5432/fleetflow"
    cors_origins: list[str] = ["http://localhost:3000"]
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = ""


settings = Settings()
