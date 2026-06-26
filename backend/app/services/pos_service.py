import uuid
from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from app.models.models import (
    Product, Category, InventoryItem, StockMovement,
    Customer, LoyaltyAccount, LoyaltyTransaction,
    Sale, SaleItem, Payment, AuditLog,
    SaleStatus, PaymentStatus, StockMovementType, LoyaltyTransactionType
)
from app.schemas.schemas import (
    ProductCreate, ProductUpdate, CategoryCreate,
    StockReceive, StockAdjust,
    CustomerCreate, CustomerUpdate,
    SaleCreate, SaleItemCreate, SaleItemUpdate,
    PaymentCreate
)
from fastapi import HTTPException, status

# ── Category Service ───────────────────────────────────────────

def create_category(db: Session, data: CategoryCreate) -> Category:
    existing = db.query(Category).filter(Category.name == data.name).first()
    if existing:
        raise HTTPException(status_code=409, detail="Category already exists")
    cat = Category(name=data.name, description=data.description)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat

def get_categories(db: Session) -> List[Category]:
    return db.query(Category).filter(Category.is_active == True).all()

# ── Product Service ────────────────────────────────────────────

def create_product(db: Session, data: ProductCreate) -> Product:
    existing = db.query(Product).filter(Product.sku == data.sku).first()
    if existing:
        raise HTTPException(status_code=409, detail="Product SKU already exists")
    product = Product(**data.model_dump())
    db.add(product)
    db.flush()
    # Auto-create inventory entry
    inv = InventoryItem(product_id=product.id, quantity=0)
    db.add(inv)
    db.commit()
    db.refresh(product)
    return product

def get_products(db: Session, search: str = None, active_only: bool = True) -> List[Product]:
    q = db.query(Product)
    if active_only:
        q = q.filter(Product.is_active == True)
    if search:
        pattern = f"%{search}%"
        q = q.filter(
            (Product.name.ilike(pattern)) |
            (Product.sku.ilike(pattern)) |
            (Product.barcode.ilike(pattern))
        )
    return q.all()

def get_product(db: Session, product_id: str) -> Product:
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

def get_product_by_barcode(db: Session, barcode: str) -> Product:
    product = db.query(Product).filter(Product.barcode == barcode, Product.is_active == True).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found for barcode")
    return product

def update_product(db: Session, product_id: str, data: ProductUpdate) -> Product:
    product = get_product(db, product_id)
    update_data = data.model_dump(exclude_unset=True)
    for key, val in update_data.items():
        setattr(product, key, val)
    db.commit()
    db.refresh(product)
    return product

# ── Inventory Service ──────────────────────────────────────────

def get_inventory(db: Session) -> List[dict]:
    items = db.query(InventoryItem).options(joinedload(InventoryItem.product)).all()
    result = []
    for item in items:
        result.append({
            "id": item.id,
            "product_id": item.product_id,
            "quantity": item.quantity,
            "product_name": item.product.name if item.product else "",
            "product_sku": item.product.sku if item.product else "",
            "reorder_level": item.product.reorder_level if item.product else 0,
            "selling_price": item.product.selling_price if item.product else 0.0,
        })
    return result

def receive_stock(db: Session, data: StockReceive, user_id: str) -> InventoryItem:
    inv = db.query(InventoryItem).filter(InventoryItem.product_id == data.product_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory item not found for product")
    inv.quantity += data.quantity
    inv.last_restocked_at = datetime.now(timezone.utc)
    movement = StockMovement(
        product_id=data.product_id,
        movement_type=StockMovementType.RECEIVE.value,
        quantity=data.quantity,
        reason=data.reason,
        performed_by=user_id
    )
    db.add(movement)
    db.commit()
    db.refresh(inv)
    return inv

def adjust_stock(db: Session, data: StockAdjust, user_id: str) -> InventoryItem:
    inv = db.query(InventoryItem).filter(InventoryItem.product_id == data.product_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    inv.quantity += data.quantity
    movement = StockMovement(
        product_id=data.product_id,
        movement_type=StockMovementType.ADJUSTMENT.value,
        quantity=data.quantity,
        reason=data.reason,
        performed_by=user_id
    )
    db.add(movement)
    db.commit()
    db.refresh(inv)
    return inv

def get_low_stock(db: Session) -> List[dict]:
    items = db.query(InventoryItem).options(joinedload(InventoryItem.product)).all()
    return [
        {
            "id": i.id, "product_id": i.product_id, "quantity": i.quantity,
            "product_name": i.product.name, "product_sku": i.product.sku,
            "reorder_level": i.product.reorder_level
        }
        for i in items if i.product and i.quantity <= i.product.reorder_level
    ]

def get_stock_movements(db: Session, product_id: str = None) -> List[StockMovement]:
    q = db.query(StockMovement).order_by(StockMovement.created_at.desc())
    if product_id:
        q = q.filter(StockMovement.product_id == product_id)
    return q.limit(200).all()

# ── Customer Service ───────────────────────────────────────────

def create_customer(db: Session, data: CustomerCreate) -> Customer:
    if data.phone:
        existing = db.query(Customer).filter(Customer.phone == data.phone).first()
        if existing:
            raise HTTPException(status_code=409, detail="Customer with this phone already exists")
    customer = Customer(**data.model_dump())
    customer.membership_id = f"MEM-{uuid.uuid4().hex[:8].upper()}"
    db.add(customer)
    db.flush()
    loyalty = LoyaltyAccount(customer_id=customer.id)
    db.add(loyalty)
    db.commit()
    db.refresh(customer)
    return customer

def get_customers(db: Session, search: str = None) -> List[Customer]:
    q = db.query(Customer).filter(Customer.is_active == True)
    if search:
        pattern = f"%{search}%"
        q = q.filter(
            (Customer.name.ilike(pattern)) |
            (Customer.phone.ilike(pattern)) |
            (Customer.membership_id.ilike(pattern))
        )
    return q.all()

def get_customer(db: Session, customer_id: str) -> Customer:
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    return c

def update_customer(db: Session, customer_id: str, data: CustomerUpdate) -> Customer:
    customer = get_customer(db, customer_id)
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(customer, key, val)
    db.commit()
    db.refresh(customer)
    return customer

# ── Loyalty Service ────────────────────────────────────────────

def get_loyalty_account(db: Session, customer_id: str) -> LoyaltyAccount:
    acc = db.query(LoyaltyAccount).filter(LoyaltyAccount.customer_id == customer_id).first()
    if not acc:
        raise HTTPException(status_code=404, detail="Loyalty account not found")
    return acc

def earn_loyalty_points(db: Session, customer_id: str, sale_id: str, amount: float):
    acc = get_loyalty_account(db, customer_id)
    points = int(amount)  # 1 point per currency unit
    acc.points_balance += points
    acc.total_points_earned += points
    txn = LoyaltyTransaction(
        account_id=acc.id,
        transaction_type=LoyaltyTransactionType.EARN.value,
        points=points,
        sale_id=sale_id,
        description=f"Earned {points} points from sale {sale_id}"
    )
    db.add(txn)
    db.commit()
    return points

def redeem_loyalty_points(db: Session, customer_id: str, points: int, sale_id: str) -> float:
    acc = get_loyalty_account(db, customer_id)
    if acc.points_balance < points:
        raise HTTPException(status_code=400, detail="Insufficient loyalty points")
    acc.points_balance -= points
    acc.total_points_redeemed += points
    txn = LoyaltyTransaction(
        account_id=acc.id,
        transaction_type=LoyaltyTransactionType.REDEEM.value,
        points=-points,
        sale_id=sale_id,
        description=f"Redeemed {points} points on sale {sale_id}"
    )
    db.add(txn)
    db.commit()
    discount = points * 0.1  # 10 points = $1 discount
    return discount

def get_loyalty_transactions(db: Session, customer_id: str) -> List[LoyaltyTransaction]:
    acc = get_loyalty_account(db, customer_id)
    return db.query(LoyaltyTransaction).filter(LoyaltyTransaction.account_id == acc.id)\
        .order_by(LoyaltyTransaction.created_at.desc()).all()

# ── Sale Service ───────────────────────────────────────────────

def _generate_invoice() -> str:
    return f"INV-{uuid.uuid4().hex[:10].upper()}"

def create_sale(db: Session, cashier_id: str, data: SaleCreate) -> Sale:
    sale = Sale(
        invoice_number=_generate_invoice(),
        cashier_id=cashier_id,
        customer_id=data.customer_id,
        status=SaleStatus.DRAFT.value,
        idempotency_key=str(uuid.uuid4())
    )
    db.add(sale)
    db.flush()
    for item_data in data.items:
        _add_item_to_sale(db, sale, item_data)
    _recalculate_sale(db, sale)
    db.commit()
    db.refresh(sale)
    return sale

def _add_item_to_sale(db: Session, sale: Sale, data: SaleItemCreate):
    product = db.query(Product).filter(Product.id == data.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail=f"Product {data.product_id} not found")
    tax_amount = round(product.selling_price * data.quantity * product.tax_rate, 2)
    line_total = round(product.selling_price * data.quantity + tax_amount, 2)
    item = SaleItem(
        sale_id=sale.id,
        product_id=product.id,
        product_name=product.name,
        product_sku=product.sku,
        quantity=data.quantity,
        unit_price=product.selling_price,
        tax_rate=product.tax_rate,
        tax_amount=tax_amount,
        line_total=line_total
    )
    db.add(item)

def add_sale_item(db: Session, sale_id: str, data: SaleItemCreate, user_id: str) -> Sale:
    sale = _get_editable_sale(db, sale_id, user_id)
    _add_item_to_sale(db, sale, data)
    _recalculate_sale(db, sale)
    db.commit()
    db.refresh(sale)
    return sale

def update_sale_item(db: Session, sale_id: str, item_id: str, data: SaleItemUpdate, user_id: str) -> Sale:
    sale = _get_editable_sale(db, sale_id, user_id)
    item = db.query(SaleItem).filter(SaleItem.id == item_id, SaleItem.sale_id == sale_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Sale item not found")
    item.quantity = data.quantity
    item.tax_amount = round(item.unit_price * data.quantity * item.tax_rate, 2)
    item.line_total = round(item.unit_price * data.quantity + item.tax_amount, 2)
    _recalculate_sale(db, sale)
    db.commit()
    db.refresh(sale)
    return sale

def remove_sale_item(db: Session, sale_id: str, item_id: str, user_id: str) -> Sale:
    sale = _get_editable_sale(db, sale_id, user_id)
    item = db.query(SaleItem).filter(SaleItem.id == item_id, SaleItem.sale_id == sale_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Sale item not found")
    db.delete(item)
    _recalculate_sale(db, sale)
    db.commit()
    db.refresh(sale)
    return sale

def _get_editable_sale(db: Session, sale_id: str, user_id: str) -> Sale:
    sale = db.query(Sale).options(joinedload(Sale.items)).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    if sale.status not in [SaleStatus.DRAFT.value, SaleStatus.HELD.value]:
        raise HTTPException(status_code=400, detail="Sale cannot be edited in current status")
    return sale

def _recalculate_sale(db: Session, sale: Sale):
    db.flush()
    items = db.query(SaleItem).filter(SaleItem.sale_id == sale.id).all()
    sale.subtotal = round(sum(i.unit_price * i.quantity for i in items), 2)
    sale.tax_amount = round(sum(i.tax_amount for i in items), 2)
    sale.grand_total = round(sale.subtotal + sale.tax_amount - sale.discount_amount, 2)

def hold_sale(db: Session, sale_id: str, user_id: str) -> Sale:
    sale = _get_editable_sale(db, sale_id, user_id)
    sale.status = SaleStatus.HELD.value
    db.commit()
    db.refresh(sale)
    return sale

def resume_sale(db: Session, sale_id: str, user_id: str) -> Sale:
    sale = db.query(Sale).filter(Sale.id == sale_id).first()
    if not sale or sale.status != SaleStatus.HELD.value:
        raise HTTPException(status_code=400, detail="Sale is not on hold")
    sale.status = SaleStatus.DRAFT.value
    db.commit()
    db.refresh(sale)
    return sale

def complete_sale(db: Session, sale_id: str, user_id: str) -> Sale:
    sale = db.query(Sale).options(joinedload(Sale.items), joinedload(Sale.payments)).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    if sale.status == SaleStatus.COMPLETED.value:
        return sale  # idempotent
    if sale.status not in [SaleStatus.DRAFT.value, SaleStatus.HELD.value]:
        raise HTTPException(status_code=400, detail="Sale cannot be completed in current status")
    items = db.query(SaleItem).filter(SaleItem.sale_id == sale.id).all()
    if not items:
        raise HTTPException(status_code=400, detail="Sale has no items")
    # Check payments cover grand total
    total_paid = sum(p.amount for p in sale.payments if p.status == PaymentStatus.COMPLETED.value)
    if total_paid < sale.grand_total:
        raise HTTPException(status_code=400, detail=f"Insufficient payment. Paid: {total_paid}, Required: {sale.grand_total}")
    # Reduce inventory
    for item in items:
        inv = db.query(InventoryItem).filter(InventoryItem.product_id == item.product_id).first()
        if inv:
            inv.quantity -= item.quantity
            movement = StockMovement(
                product_id=item.product_id,
                movement_type=StockMovementType.SALE.value,
                quantity=-item.quantity,
                reference=sale.invoice_number,
                reason=f"Sale {sale.invoice_number}",
                performed_by=user_id
            )
            db.add(movement)
    sale.status = SaleStatus.COMPLETED.value
    sale.completed_at = datetime.now(timezone.utc)
    # Earn loyalty points for customer
    if sale.customer_id:
        points = earn_loyalty_points(db, sale.customer_id, sale.id, sale.grand_total)
        sale.loyalty_points_earned = points
    db.commit()
    db.refresh(sale)
    return sale

def void_sale(db: Session, sale_id: str, user_id: str) -> Sale:
    sale = db.query(Sale).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    if sale.status == SaleStatus.COMPLETED.value:
        raise HTTPException(status_code=400, detail="Completed sales must be refunded, not voided")
    sale.status = SaleStatus.VOIDED.value
    db.commit()
    db.refresh(sale)
    return sale

def get_sale(db: Session, sale_id: str) -> Sale:
    sale = db.query(Sale).options(
        joinedload(Sale.items), joinedload(Sale.payments)
    ).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    return sale

def get_sales(db: Session, status_filter: str = None, limit: int = 50) -> List[Sale]:
    q = db.query(Sale).options(joinedload(Sale.items), joinedload(Sale.payments))
    if status_filter:
        q = q.filter(Sale.status == status_filter)
    return q.order_by(Sale.created_at.desc()).limit(limit).all()

# ── Payment Service ────────────────────────────────────────────

def add_payment(db: Session, sale_id: str, data: PaymentCreate) -> Payment:
    sale = db.query(Sale).filter(Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    if sale.status not in [SaleStatus.DRAFT.value, SaleStatus.HELD.value]:
        raise HTTPException(status_code=400, detail="Cannot add payment to sale in current status")
    payment = Payment(
        sale_id=sale_id,
        method=data.method,
        amount=data.amount,
        status=PaymentStatus.COMPLETED.value if data.method == "cash" else PaymentStatus.PENDING.value,
        reference=data.reference
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment

def get_sale_payments(db: Session, sale_id: str) -> List[Payment]:
    return db.query(Payment).filter(Payment.sale_id == sale_id).all()

def confirm_payment(db: Session, payment_id: str) -> Payment:
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    if payment.status == PaymentStatus.COMPLETED.value:
        return payment  # idempotent
    payment.status = PaymentStatus.COMPLETED.value
    db.commit()
    db.refresh(payment)
    return payment

# ── Audit Service ──────────────────────────────────────────────

def create_audit_log(db: Session, user_id: str, action: str, entity_type: str,
                     entity_id: str = None, details: str = ""):
    log = AuditLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details
    )
    db.add(log)
    db.commit()

def get_audit_logs(db: Session, limit: int = 100) -> List[AuditLog]:
    return db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()

# ── Report Service ─────────────────────────────────────────────

def get_daily_sales_report(db: Session, date_str: str = None) -> dict:
    from datetime import date
    if date_str:
        target = datetime.strptime(date_str, "%Y-%m-%d").date()
    else:
        target = date.today()

    sales = db.query(Sale).filter(
        Sale.status == SaleStatus.COMPLETED.value,
    ).all()

    day_sales = [s for s in sales if s.completed_at and s.completed_at.date() == target]

    total_sales = sum(s.grand_total for s in day_sales)
    total_tax = sum(s.tax_amount for s in day_sales)
    total_discount = sum(s.discount_amount for s in day_sales)
    total_items = 0
    for s in day_sales:
        items = db.query(SaleItem).filter(SaleItem.sale_id == s.id).all()
        total_items += sum(i.quantity for i in items)

    return {
        "date": str(target),
        "total_sales": round(total_sales, 2),
        "total_transactions": len(day_sales),
        "total_items_sold": total_items,
        "total_tax": round(total_tax, 2),
        "total_discount": round(total_discount, 2)
    }

def get_payment_summary(db: Session) -> List[dict]:
    payments = db.query(Payment).filter(Payment.status == PaymentStatus.COMPLETED.value).all()
    summary = {}
    for p in payments:
        if p.method not in summary:
            summary[p.method] = {"method": p.method, "total_amount": 0, "transaction_count": 0}
        summary[p.method]["total_amount"] = round(summary[p.method]["total_amount"] + p.amount, 2)
        summary[p.method]["transaction_count"] += 1
    return list(summary.values())

def get_product_performance(db: Session, limit: int = 20) -> List[dict]:
    items = db.query(SaleItem).join(Sale).filter(Sale.status == SaleStatus.COMPLETED.value).all()
    perf = {}
    for i in items:
        if i.product_id not in perf:
            perf[i.product_id] = {
                "product_id": i.product_id,
                "product_name": i.product_name,
                "total_quantity_sold": 0,
                "total_revenue": 0
            }
        perf[i.product_id]["total_quantity_sold"] += i.quantity
        perf[i.product_id]["total_revenue"] = round(perf[i.product_id]["total_revenue"] + i.line_total, 2)
    sorted_perf = sorted(perf.values(), key=lambda x: x["total_revenue"], reverse=True)
    return sorted_perf[:limit]
