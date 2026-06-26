from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import User
from app.schemas.schemas import (
    SaleCreate, SaleItemCreate, SaleItemUpdate, SaleResponse, SaleItemResponse,
    PaymentCreate, PaymentResponse, LoyaltyRedeemRequest
)
from app.services.pos_service import (
    create_sale, add_sale_item, update_sale_item, remove_sale_item,
    hold_sale, resume_sale, complete_sale, void_sale,
    get_sale, get_sales, add_payment, get_sale_payments,
    confirm_payment, create_audit_log, redeem_loyalty_points
)

router = APIRouter(prefix="/sales", tags=["sales"])

@router.post("", status_code=201)
def new_sale(
    data: SaleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sale = create_sale(db, current_user.id, data)
    return _sale_dict(sale)

@router.get("")
def list_sales(
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sales = get_sales(db, status)
    return [_sale_dict(s) for s in sales]

@router.get("/{sale_id}")
def get_single_sale(
    sale_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return _sale_dict(get_sale(db, sale_id))

@router.post("/{sale_id}/items")
def add_item(
    sale_id: str,
    data: SaleItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sale = add_sale_item(db, sale_id, data, current_user.id)
    return _sale_dict(sale)

@router.patch("/{sale_id}/items/{item_id}")
def update_item(
    sale_id: str,
    item_id: str,
    data: SaleItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sale = update_sale_item(db, sale_id, item_id, data, current_user.id)
    return _sale_dict(sale)

@router.delete("/{sale_id}/items/{item_id}")
def delete_item(
    sale_id: str,
    item_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sale = remove_sale_item(db, sale_id, item_id, current_user.id)
    return _sale_dict(sale)

@router.post("/{sale_id}/hold")
def hold(
    sale_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return _sale_dict(hold_sale(db, sale_id, current_user.id))

@router.post("/{sale_id}/resume")
def resume(
    sale_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return _sale_dict(resume_sale(db, sale_id, current_user.id))

@router.post("/{sale_id}/complete")
def complete(
    sale_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sale = complete_sale(db, sale_id, current_user.id)
    create_audit_log(db, current_user.id, "COMPLETE_SALE", "sale", sale.id,
                     f"Invoice {sale.invoice_number}, Total: {sale.grand_total}")
    return _sale_dict(sale)

@router.post("/{sale_id}/void")
def void(
    sale_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sale = void_sale(db, sale_id, current_user.id)
    create_audit_log(db, current_user.id, "VOID_SALE", "sale", sale.id)
    return _sale_dict(sale)

# ── Payments on Sale ───────────────────────────────────────────

@router.post("/{sale_id}/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    sale_id: str,
    data: PaymentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return add_payment(db, sale_id, data)

@router.get("/{sale_id}/payments", response_model=List[PaymentResponse])
def list_payments(
    sale_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_sale_payments(db, sale_id)

# ── Loyalty Redemption on Sale ─────────────────────────────────

@router.post("/{sale_id}/loyalty/redeem")
def redeem_loyalty(
    sale_id: str,
    data: LoyaltyRedeemRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sale = get_sale(db, sale_id)
    if not sale.customer_id:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="No customer attached to sale")
    discount = redeem_loyalty_points(db, sale.customer_id, data.points, sale.id)
    sale.discount_amount = round(sale.discount_amount + discount, 2)
    sale.loyalty_points_redeemed = data.points
    sale.grand_total = round(sale.subtotal + sale.tax_amount - sale.discount_amount, 2)
    db.commit()
    return _sale_dict(sale)

def _sale_dict(sale):
    return {
        "id": sale.id,
        "invoice_number": sale.invoice_number,
        "cashier_id": sale.cashier_id,
        "customer_id": sale.customer_id,
        "status": sale.status,
        "subtotal": sale.subtotal,
        "tax_amount": sale.tax_amount,
        "discount_amount": sale.discount_amount,
        "grand_total": sale.grand_total,
        "loyalty_points_earned": sale.loyalty_points_earned,
        "loyalty_points_redeemed": sale.loyalty_points_redeemed,
        "items": [
            {
                "id": i.id, "product_id": i.product_id,
                "product_name": i.product_name, "product_sku": i.product_sku,
                "quantity": i.quantity, "unit_price": i.unit_price,
                "tax_rate": i.tax_rate, "tax_amount": i.tax_amount,
                "discount_amount": i.discount_amount, "line_total": i.line_total
            } for i in (sale.items or [])
        ],
        "payments": [
            {
                "id": p.id, "sale_id": p.sale_id, "method": p.method,
                "amount": p.amount, "status": p.status, "reference": p.reference,
                "created_at": str(p.created_at) if p.created_at else None
            } for p in (sale.payments or [])
        ],
        "created_at": str(sale.created_at) if sale.created_at else None,
        "completed_at": str(sale.completed_at) if sale.completed_at else None
    }
