from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    secret_key: str
    frontend_url: str = "http://localhost:3000"
    token_expire_minutes: int = 60 * 24

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
