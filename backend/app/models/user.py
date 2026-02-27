from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr
    wallet_address: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserInDB(UserBase):
    id: Optional[str] = Field(alias="_id")
    hashed_password: str
    is_active: bool = True
    two_fa_enabled: bool = False
    two_fa_secret: Optional[str] = None
    created_at: datetime = datetime.utcnow()

    class Config:
        populate_by_name = True