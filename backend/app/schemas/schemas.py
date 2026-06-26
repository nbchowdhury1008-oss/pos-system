from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime

# ── Auth Schemas ───────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class RefreshRequest(BaseModel):
    refresh_token: str

# ── User Schemas ───────────────────────────────────────────────

class UserCreate(BaseModel):
    email: str
    username: str
    full_name: str
    password: str = Field(min_length=6)
    role: str = "cashier"

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None

class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    full_name: str
    role: str
    status: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class PasswordReset(BaseModel):
    new_password: str = Field(min_length=6)

# ── Category Schemas ───────────────────────────────────────────

class CategoryCreate(BaseModel):
    name: str
    description: str = ""

class CategoryResponse(BaseModel):
    id: str
    name: str
    description: str
    is_active: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Product Schemas ────────────────────────────────────────────

class ProductCreate(BaseModel):
    name: str
    sku: str
    barcode: Optional[str] = None
    description: str = ""
    category_id: Optional[str] = None
    unit: str = "pcs"
    cost_price: float = 0.0
    selling_price: float
    tax_rate: float = 0.0
    image_url: str = ""
    reorder_level: int = 10

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    barcode: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[str] = None
    unit: Optional[str] = None
    cost_price: Optional[float] = None
    selling_price: Optional[float] = None
    tax_rate: Optional[float] = None
    image_url: Optional[str] = None
    is_active: Optional[bool] = None
    reorder_level: Optional[int] = None

class ProductResponse(BaseModel):
    id: str
    name: str
    sku: str
    barcode: Optional[str] = None
    description: str
    category_id: Optional[str] = None
    unit: str
    cost_price: float
    selling_price: float
    tax_rate: float
    image_url: str
    is_active: bool
    reorder_level: int
    stock_quantity: Optional[int] = 0
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Inventory Schemas ──────────────────────────────────────────

class StockReceive(BaseModel):
    product_id: str
    quantity: int = Field(gt=0)
    reason: str = "Stock received"

class StockAdjust(BaseModel):
    product_id: str
    quantity: int
    reason: str

class StockMovementResponse(BaseModel):
    id: str
    product_id: str
    movement_type: str
    quantity: int
    reference: str
    reason: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class InventoryResponse(BaseModel):
    id: str
    product_id: str
    quantity: int
    product_name: Optional[str] = None
    product_sku: Optional[str] = None

    class Config:
        from_attributes = True

# ── Customer Schemas ───────────────────────────────────────────

class CustomerCreate(BaseModel):
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    address: str = ""

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None

class CustomerResponse(BaseModel):
    id: str
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    membership_id: Optional[str] = None
    address: str
    is_active: bool
    loyalty_points: Optional[int] = 0
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Loyalty Schemas ────────────────────────────────────────────

class LoyaltyAccountResponse(BaseModel):
    id: str
    customer_id: str
    points_balance: int
    total_points_earned: int
    total_points_redeemed: int
    tier: str

    class Config:
        from_attributes = True

class LoyaltyRedeemRequest(BaseModel):
    points: int = Field(gt=0)

class LoyaltyTransactionResponse(BaseModel):
    id: str
    transaction_type: str
    points: int
    sale_id: Optional[str] = None
    description: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Sale Schemas ───────────────────────────────────────────────

class SaleItemCreate(BaseModel):
    product_id: str
    quantity: int = Field(gt=0, default=1)

class SaleItemUpdate(BaseModel):
    quantity: int = Field(gt=0)

class SaleItemResponse(BaseModel):
    id: str
    product_id: str
    product_name: str
    product_sku: str
    quantity: int
    unit_price: float
    tax_rate: float
    tax_amount: float
    discount_amount: float
    line_total: float

    class Config:
        from_attributes = True

class SaleCreate(BaseModel):
    customer_id: Optional[str] = None
    items: List[SaleItemCreate] = []

class SaleResponse(BaseModel):
    id: str
    invoice_number: str
    cashier_id: str
    customer_id: Optional[str] = None
    status: str
    subtotal: float
    tax_amount: float
    discount_amount: float
    grand_total: float
    loyalty_points_earned: int
    loyalty_points_redeemed: int
    items: List[SaleItemResponse] = []
    payments: List["PaymentResponse"] = []
    created_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Payment Schemas ────────────────────────────────────────────

class PaymentCreate(BaseModel):
    method: str
    amount: float = Field(gt=0)
    reference: str = ""

class PaymentResponse(BaseModel):
    id: str
    sale_id: str
    method: str
    amount: float
    status: str
    reference: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Report Schemas ─────────────────────────────────────────────

class DailySalesReport(BaseModel):
    date: str
    total_sales: float
    total_transactions: int
    total_items_sold: int
    total_tax: float
    total_discount: float

class PaymentSummary(BaseModel):
    method: str
    total_amount: float
    transaction_count: int

class ProductPerformance(BaseModel):
    product_id: str
    product_name: str
    total_quantity_sold: int
    total_revenue: float

# ── Audit Schemas ──────────────────────────────────────────────

class AuditLogResponse(BaseModel):
    id: str
    user_id: Optional[str] = None
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    details: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
