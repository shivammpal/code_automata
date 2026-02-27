import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

class Settings:
    PROJECT_NAME: str = "CryptoLegacy API"
    MONGODB_URL: str = os.getenv("MONGODB_URL")
    DATABASE_NAME: str = "cryptolegacy_db"
    SECRET_KEY: str = os.getenv("SECRET_KEY")
    ALGORITHM: str = os.getenv("ALGORITHM")

settings = Settings()
client = AsyncIOMotorClient(settings.MONGODB_URL)
db = client[settings.DATABASE_NAME]