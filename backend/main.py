from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.generate import router

app = FastAPI(title="Node AI UI Backend")

# CORS middleware for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(router, prefix="/api")


@app.get("/")
async def root():
    return {"message": "Node AI UI API", "status": "running"}


@app.get("/health")
async def health():
    return {"status": "healthy"}
