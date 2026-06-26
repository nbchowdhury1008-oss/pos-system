from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.deps import get_current_user, require_role
from app.models.models import User
from app.schemas.schemas import StockReceive, StockAdjust, StockMovementResponse
from app.services.pos_service import (
    get_inventory, receive_stock, adjust_stock, get_low_stock,
    get_stock_movements, create_audit_log
)

router = APIRouter(prefix="/inventory", tags=["inventory"])

@router.get("")
def list_inventory(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_inventory(db)

@router.post("/receive")
def receive(
    data: StockReceive,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager", "inventory_clerk"))
):
    inv = receive_stock(db, data, current_user.id)
    create_audit_log(db, current_user.id, "STOCK_RECEIVE", "inventory", inv.id,
                     f"Received {data.quantity} for product {data.product_id}")
    return {"message": "Stock received", "quantity": inv.quantity}

@router.post("/adjust")
def adjust(
    data: StockAdjust,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager"))
):
    inv = adjust_stock(db, data, current_user.id)
    create_audit_log(db, current_user.id, "STOCK_ADJUST", "inventory", inv.id,
                     f"Adjusted {data.quantity} for product {data.product_id}: {data.reason}")
    return {"message": "Stock adjusted", "quantity": inv.quantity}

@router.get("/low-stock")
def low_stock(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_low_stock(db)

@router.get("/movements", response_model=List[StockMovementResponse])
def movements(
    product_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_stock_movements(db, product_id)
