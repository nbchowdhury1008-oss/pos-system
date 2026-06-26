from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.models import User, Sale
from app.schemas.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse,
    LoyaltyAccountResponse, LoyaltyTransactionResponse
)
from app.services.pos_service import (
    create_customer, get_customers, get_customer, update_customer,
    get_loyalty_account, get_loyalty_transactions, create_audit_log
)

router = APIRouter(prefix="/customers", tags=["customers"])

@router.post("", response_model=CustomerResponse, status_code=201)
def new_customer(
    data: CustomerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = create_customer(db, data)
    create_audit_log(db, current_user.id, "CREATE_CUSTOMER", "customer", customer.id)
    return _customer_response(db, customer)

@router.get("")
def list_customers(
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customers = get_customers(db, search)
    return [_customer_response(db, c) for c in customers]

@router.get("/{customer_id}")
def get_single_customer(
    customer_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return _customer_response(db, get_customer(db, customer_id))

@router.patch("/{customer_id}")
def update_existing_customer(
    customer_id: str,
    data: CustomerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = update_customer(db, customer_id, data)
    return _customer_response(db, customer)

@router.get("/{customer_id}/purchases")
def customer_purchases(
    customer_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sales = db.query(Sale).filter(Sale.customer_id == customer_id).order_by(Sale.created_at.desc()).limit(50).all()
    return [
        {
            "id": s.id, "invoice_number": s.invoice_number, "status": s.status,
            "grand_total": s.grand_total, "created_at": str(s.created_at) if s.created_at else None
        }
        for s in sales
    ]

@router.get("/{customer_id}/loyalty", response_model=LoyaltyAccountResponse)
def customer_loyalty(
    customer_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_loyalty_account(db, customer_id)

@router.get("/{customer_id}/loyalty/transactions", response_model=List[LoyaltyTransactionResponse])
def customer_loyalty_transactions(
    customer_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_loyalty_transactions(db, customer_id)

def _customer_response(db, customer):
    from app.models.models import LoyaltyAccount
    loyalty = db.query(LoyaltyAccount).filter(LoyaltyAccount.customer_id == customer.id).first()
    return CustomerResponse(
        id=customer.id, name=customer.name, phone=customer.phone,
        email=customer.email, membership_id=customer.membership_id,
        address=customer.address, is_active=customer.is_active,
        loyalty_points=loyalty.points_balance if loyalty else 0,
        created_at=customer.created_at
    )
