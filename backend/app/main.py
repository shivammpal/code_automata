from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import auth

app = FastAPI(title="CryptoLegacy API")

# Updated CORS to strictly permit your frontend address
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Authentication Routes
app.include_router(auth.router)

@app.get("/")
async def root():
    return {"status": "online", "message": "Welcome to CryptoLegacy Protocol"}