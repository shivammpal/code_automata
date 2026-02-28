from fastapi import APIRouter, HTTPException, status, Depends
from app.models.user import UserCreate
from app.core.security import get_password_hash, verify_password, create_access_token
from app.core.config import db
from datetime import datetime
from pydantic import BaseModel, Field
from typing import List
from fastapi import Query
import resend
import os

resend.api_key = os.getenv("RESEND_API_KEY")

router = APIRouter(prefix="/auth", tags=["Authentication"])

class WalletLink(BaseModel):
    email: str
    wallet_address: str

# 1. Define the Nominee Structure
class NomineeCreate(BaseModel):
    email: str
    name: str
    wallet_address: str
    share_percentage: int = Field(..., ge=1, le=100)
    document_cid: str = ""
    status: str = "Pending"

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

@router.post("/link-wallet")
async def link_wallet(data: WalletLink):
    user = await db["users"].find_one({"email": data.email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Update the user document with the wallet address
    await db["users"].update_one(
        {"email": data.email},
        {"$set": {"wallet_address": data.wallet_address}}
    )
    return {"message": "Wallet linked successfully to protocol identity"}

# 2. Add the Endpoint to save Nominees
@router.post("/add-nominee")
async def add_nominee(email: str, nominee: NomineeCreate):
    user = await db["users"].find_one({"email": email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Push the nominee with the "Pending" status to MongoDB
    await db["users"].update_one(
        {"email": email},
        {"$push": {"nominees": nominee.dict()}}
    )

    # Send the email via Resend
    try:
        resend.Emails.send({
            "from": "onboarding@resend.dev", # Use your verified domain in production
            "to": nominee.email,
            "subject": "Action Required: CryptoLegacy Nominee Invitation",
            "html": f"""
                <h3>Invitation to Join CryptoLegacy</h3>
                <p>You have been added as a beneficiary by <strong>{email}</strong>.</p>
                <p>In the event of their inactivity, you will have access to the inherited assets.</p>
                <p>Please visit the dashboard to verify your identity.</p>
            """
        })
    except Exception as e:
        print(f"Email failed to send: {e}")
        # We don't raise an error here so the nominee is still saved to DB

    return {"message": "Nominee added and invitation sent"}

# 3. Add Endpoint to fetch Nominees
@router.get("/nominees")
async def get_nominees(email: str):
    user = await db["users"].find_one({"email": email})
    return {"nominees": user.get("nominees", [])}

@router.get("/check-protocol/{owner_wallet}")
async def check_protocol_status(owner_wallet: str):
    # Find the user by their connected wallet address
    user = await db["users"].find_one({"wallet_address": owner_wallet})
    if not user:
        raise HTTPException(status_code=404, detail="Protocol not found for this address")
    
    # In a real scenario, we would also call the Smart Contract here 
    # to see if 'isUserInactive()' returns true.
    return {
        "owner": user["email"],
        "nominees_count": len(user.get("nominees", [])),
        "status": "Monitoring"
    }