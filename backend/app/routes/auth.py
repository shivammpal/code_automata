from fastapi import APIRouter, HTTPException, status, Depends
from app.models.user import UserCreate
from app.core.security import get_password_hash, verify_password, create_access_token
from app.core.config import db
from datetime import datetime

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(user: UserCreate):
    # 1. Check if user already exists
    existing_user = await db.users.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(
            status_code=400, 
            detail="A user with this email already exists."
        )
    
    # 2. Prepare user data
    user_dict = user.dict()
    password = user_dict.pop("password")
    hashed_password = get_password_hash(password)
    
    new_user = {
        **user_dict,
        "hashed_password": hashed_password,
        "is_active": True,
        "two_fa_enabled": False,
        "created_at": datetime.utcnow()
    }
    
    # 3. Insert into MongoDB
    result = await db.users.insert_one(new_user)
    return {"message": "User registered successfully", "user_id": str(result.inserted_id)}

@router.post("/login")
async def login(user_credentials: UserCreate): # Using UserCreate for email/pass check
    # 1. Find user by email
    user = await db.users.find_one({"email": user_credentials.email})
    
    # 2. Verify existence and password
    if not user or not verify_password(user_credentials.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # 3. Create JWT Token
    access_token = create_access_token(data={"sub": user["email"]})
    
    return {
        "access_token": access_token, 
        "token_type": "bearer",
        "email": user["email"]
    }