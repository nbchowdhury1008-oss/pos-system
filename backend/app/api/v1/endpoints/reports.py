from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.core.database import get_db
from app.core.deps import require_role
from app.models.models import User
from app.schemas.schemas import AuditLogResponse
from app.services.pos_service import (
    get_daily_sales_report, get_payment_summary, get_product_performance,
    get_low_stock, get_audit_logs
)
from typing import List

router = APIRouter(prefix="/reports", tags=["reports"])
audit_router = APIRouter(prefix="/audit-logs", tags=["audit"])

@router.get("/sales/daily")
def daily_sales(
    date: Optional[str] = Query(None, description="YYYY-MM-DD"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager"))
):
    return get_daily_sales_report(db, date)

@router.get("/payments/summary")
def payment_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager"))
):
    return get_payment_summary(db)

@router.get("/products/performance")
def product_performance(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager"))
):
    return get_product_performance(db)

@router.get("/inventory/low-stock")
def low_stock_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager", "inventory_clerk"))
):
    return get_low_stock(db)

# ── Audit Logs ─────────────────────────────────────────────────

@audit_router.get("", response_model=List[AuditLogResponse])
def list_audit_logs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    return get_audit_logs(db)
