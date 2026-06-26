from fastapi import APIRouter
from app.api.v1.endpoints import (
    health, auth, products, inventory, sales, customers, reports
)

api_router = APIRouter()
api_router.include_router(health.router, prefix="", tags=["health"])
api_router.include_router(auth.router)
api_router.include_router(auth.users_router)
api_router.include_router(products.router)
api_router.include_router(products.cat_router)
api_router.include_router(inventory.router)
api_router.include_router(sales.router)
api_router.include_router(customers.router)
api_router.include_router(reports.router)
api_router.include_router(reports.audit_router)

