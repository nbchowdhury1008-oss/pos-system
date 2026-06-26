from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.deps import get_current_user, require_role
from app.models.models import User
from app.schemas.schemas import (
    ProductCreate, ProductUpdate, ProductResponse,
    CategoryCreate, CategoryResponse
)
from app.services.pos_service import (
    create_product, get_products, get_product, get_product_by_barcode,
    update_product, create_category, get_categories, create_audit_log
)

router = APIRouter(prefix="/products", tags=["products"])
cat_router = APIRouter(prefix="/categories", tags=["categories"])

@router.post("", response_model=ProductResponse, status_code=201)
def create_new_product(
    data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager"))
):
    product = create_product(db, data)
    create_audit_log(db, current_user.id, "CREATE_PRODUCT", "product", product.id)
    return _product_response(db, product)

@router.get("", response_model=List[ProductResponse])
def list_products(
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    products = get_products(db, search)
    return [_product_response(db, p) for p in products]

@router.get("/barcode/{barcode}", response_model=ProductResponse)
def lookup_barcode(
    barcode: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = get_product_by_barcode(db, barcode)
    return _product_response(db, product)

@router.get("/{product_id}", response_model=ProductResponse)
def get_single_product(
    product_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = get_product(db, product_id)
    return _product_response(db, product)

@router.patch("/{product_id}", response_model=ProductResponse)
def update_existing_product(
    product_id: str,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager"))
):
    product = update_product(db, product_id, data)
    create_audit_log(db, current_user.id, "UPDATE_PRODUCT", "product", product.id)
    return _product_response(db, product)

def _product_response(db, product):
    from app.models.models import InventoryItem
    inv = db.query(InventoryItem).filter(InventoryItem.product_id == product.id).first()
    return ProductResponse(
        id=product.id, name=product.name, sku=product.sku,
        barcode=product.barcode, description=product.description,
        category_id=product.category_id, unit=product.unit,
        cost_price=product.cost_price, selling_price=product.selling_price,
        tax_rate=product.tax_rate, image_url=product.image_url,
        is_active=product.is_active, reorder_level=product.reorder_level,
        stock_quantity=inv.quantity if inv else 0,
        created_at=product.created_at
    )

# ── Categories ─────────────────────────────────────────────────

@cat_router.post("", response_model=CategoryResponse, status_code=201)
def create_new_category(
    data: CategoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager"))
):
    return create_category(db, data)

@cat_router.get("", response_model=List[CategoryResponse])
def list_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_categories(db)
