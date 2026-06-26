import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Text, ForeignKey,
    Enum as SQLEnum, Index, UniqueConstraint, Numeric
)
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum

def generate_uuid():
    return str(uuid.uuid4())

def utc_now():
    return datetime.now(timezone.utc)

# ── Enums ──────────────────────────────────────────────────────

class UserStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    LOCKED = "locked"

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    MANAGER = "manager"
    CASHIER = "cashier"
    INVENTORY_CLERK = "inventory_clerk"

class SaleStatus(str, enum.Enum):
    DRAFT = "draft"
    HELD = "held"
    COMPLETED = "completed"
    VOIDED = "voided"
    REFUNDED = "refunded"
    PARTIALLY_REFUNDED = "partially_refunded"

class PaymentMethod(str, enum.Enum):
    CASH = "cash"
    CARD = "card"
    MFS = "mfs"
    QR = "qr"
    ONLINE = "online"

class PaymentStatus(str, enum.Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"

class StockMovementType(str, enum.Enum):
    RECEIVE = "receive"
    SALE = "sale"
    RETURN = "return"
    ADJUSTMENT = "adjustment"
    DAMAGE = "damage"
    EXPIRED = "expired"

class LoyaltyTransactionType(str, enum.Enum):
    EARN = "earn"
    REDEEM = "redeem"
    EXPIRE = "expire"
    ADJUSTMENT = "adjustment"

# ── User Model ─────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=generate_uuid)
    email = Column(String, unique=True, nullable=False, index=True)
    username = Column(String, unique=True, nullable=False, index=True)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default=UserRole.CASHIER.value)
    status = Column(String, default=UserStatus.ACTIVE.value)
    failed_login_attempts = Column(Integer, default=0)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    sales = relationship("Sale", back_populates="cashier")

# ── Category Model ─────────────────────────────────────────────

class Category(Base):
    __tablename__ = "categories"
    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, unique=True, nullable=False)
    description = Column(Text, default="")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)

    products = relationship("Product", back_populates="category")

# ── Product Model ──────────────────────────────────────────────

class Product(Base):
    __tablename__ = "products"
    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False, index=True)
    sku = Column(String, unique=True, nullable=False, index=True)
    barcode = Column(String, unique=True, nullable=True, index=True)
    description = Column(Text, default="")
    category_id = Column(String, ForeignKey("categories.id"), nullable=True)
    unit = Column(String, default="pcs")
    cost_price = Column(Float, default=0.0)
    selling_price = Column(Float, nullable=False)
    tax_rate = Column(Float, default=0.0)
    image_url = Column(String, default="")
    is_active = Column(Boolean, default=True)
    reorder_level = Column(Integer, default=10)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    category = relationship("Category", back_populates="products")
    inventory = relationship("InventoryItem", back_populates="product", uselist=False)
    sale_items = relationship("SaleItem", back_populates="product")
    stock_movements = relationship("StockMovement", back_populates="product")

# ── Inventory Model ────────────────────────────────────────────

class InventoryItem(Base):
    __tablename__ = "inventory_items"
    id = Column(String, primary_key=True, default=generate_uuid)
    product_id = Column(String, ForeignKey("products.id"), unique=True, nullable=False)
    quantity = Column(Integer, default=0)
    last_restocked_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    product = relationship("Product", back_populates="inventory")

class StockMovement(Base):
    __tablename__ = "stock_movements"
    id = Column(String, primary_key=True, default=generate_uuid)
    product_id = Column(String, ForeignKey("products.id"), nullable=False)
    movement_type = Column(String, nullable=False)
    quantity = Column(Integer, nullable=False)
    reference = Column(String, default="")
    reason = Column(Text, default="")
    performed_by = Column(String, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    product = relationship("Product", back_populates="stock_movements")

# ── Customer Model ─────────────────────────────────────────────

class Customer(Base):
    __tablename__ = "customers"
    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    phone = Column(String, unique=True, nullable=True, index=True)
    email = Column(String, unique=True, nullable=True)
    membership_id = Column(String, unique=True, nullable=True)
    address = Column(Text, default="")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    loyalty_account = relationship("LoyaltyAccount", back_populates="customer", uselist=False)
    sales = relationship("Sale", back_populates="customer")

# ── Loyalty Models ─────────────────────────────────────────────

class LoyaltyAccount(Base):
    __tablename__ = "loyalty_accounts"
    id = Column(String, primary_key=True, default=generate_uuid)
    customer_id = Column(String, ForeignKey("customers.id"), unique=True, nullable=False)
    points_balance = Column(Integer, default=0)
    total_points_earned = Column(Integer, default=0)
    total_points_redeemed = Column(Integer, default=0)
    tier = Column(String, default="bronze")
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    customer = relationship("Customer", back_populates="loyalty_account")
    transactions = relationship("LoyaltyTransaction", back_populates="account")

class LoyaltyTransaction(Base):
    __tablename__ = "loyalty_transactions"
    id = Column(String, primary_key=True, default=generate_uuid)
    account_id = Column(String, ForeignKey("loyalty_accounts.id"), nullable=False)
    transaction_type = Column(String, nullable=False)
    points = Column(Integer, nullable=False)
    sale_id = Column(String, nullable=True)
    description = Column(Text, default="")
    created_at = Column(DateTime, default=utc_now)

    account = relationship("LoyaltyAccount", back_populates="transactions")

# ── Sale Models ────────────────────────────────────────────────

class Sale(Base):
    __tablename__ = "sales"
    id = Column(String, primary_key=True, default=generate_uuid)
    invoice_number = Column(String, unique=True, nullable=False, index=True)
    cashier_id = Column(String, ForeignKey("users.id"), nullable=False)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=True)
    status = Column(String, default=SaleStatus.DRAFT.value)
    subtotal = Column(Float, default=0.0)
    tax_amount = Column(Float, default=0.0)
    discount_amount = Column(Float, default=0.0)
    grand_total = Column(Float, default=0.0)
    loyalty_points_earned = Column(Integer, default=0)
    loyalty_points_redeemed = Column(Integer, default=0)
    notes = Column(Text, default="")
    idempotency_key = Column(String, unique=True, nullable=True)
    created_at = Column(DateTime, default=utc_now)
    completed_at = Column(DateTime, nullable=True)

    cashier = relationship("User", back_populates="sales")
    customer = relationship("Customer", back_populates="sales")
    items = relationship("SaleItem", back_populates="sale", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="sale", cascade="all, delete-orphan")

class SaleItem(Base):
    __tablename__ = "sale_items"
    id = Column(String, primary_key=True, default=generate_uuid)
    sale_id = Column(String, ForeignKey("sales.id"), nullable=False)
    product_id = Column(String, ForeignKey("products.id"), nullable=False)
    product_name = Column(String, nullable=False)
    product_sku = Column(String, nullable=False)
    quantity = Column(Integer, nullable=False, default=1)
    unit_price = Column(Float, nullable=False)
    tax_rate = Column(Float, default=0.0)
    tax_amount = Column(Float, default=0.0)
    discount_amount = Column(Float, default=0.0)
    line_total = Column(Float, nullable=False)
    created_at = Column(DateTime, default=utc_now)

    sale = relationship("Sale", back_populates="items")
    product = relationship("Product", back_populates="sale_items")

# ── Payment Model ──────────────────────────────────────────────

class Payment(Base):
    __tablename__ = "payments"
    id = Column(String, primary_key=True, default=generate_uuid)
    sale_id = Column(String, ForeignKey("sales.id"), nullable=False)
    method = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    status = Column(String, default=PaymentStatus.PENDING.value)
    reference = Column(String, default="")
    provider_data = Column(Text, default="")
    created_at = Column(DateTime, default=utc_now)

    sale = relationship("Sale", back_populates="payments")

# ── Audit Log Model ────────────────────────────────────────────

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, nullable=True)
    action = Column(String, nullable=False)
    entity_type = Column(String, nullable=False)
    entity_id = Column(String, nullable=True)
    details = Column(Text, default="")
    ip_address = Column(String, default="")
    created_at = Column(DateTime, default=utc_now)
