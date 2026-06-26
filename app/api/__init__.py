from fastapi import APIRouter
from .routes.auth import router as auth_router
from .routes.applications import router as applications_router
from .routes.admin import router as admin_router

api_router = APIRouter(prefix="/api")
api_router.include_router(auth_router)
api_router.include_router(applications_router)
api_router.include_router(admin_router)