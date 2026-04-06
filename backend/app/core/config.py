from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "Lab Ingestion Backend"
    database_url: str

    aws_access_key_id: str | None = None
    aws_secret_access_key: str | None = None
    aws_region: str | None = None
    s3_bucket_name: str | None = None

    elation_base_url: str | None = None
    elation_api_key: str | None = None
    elation_lab_results_endpoint: str | None = None
    elation_use_stub: bool = True

    class Config:
        env_file = ".env"


settings = Settings()