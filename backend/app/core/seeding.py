from sqlalchemy.orm import Session
from app.models.models import User, Category, Product, InventoryItem, UserRole, UserStatus
from app.core.security import get_password_hash

def seed_database(db: Session):
    # Check if we already have users
    user_count = db.query(User).count()
    if user_count > 0:
        return

    print("Seeding database...")

    # 1. Create Users
    admin_user = User(
        email="admin@example.com",
        username="admin",
        full_name="Admin User",
        hashed_password=get_password_hash("admin123"),
        role=UserRole.ADMIN.value,
        status=UserStatus.ACTIVE.value
    )
    cashier_user = User(
        email="cashier@example.com",
        username="cashier",
        full_name="Cashier User",
        hashed_password=get_password_hash("cashier123"),
        role=UserRole.CASHIER.value,
        status=UserStatus.ACTIVE.value
    )
    db.add(admin_user)
    db.add(cashier_user)
    db.commit()

    # 2. Create Categories
    beverages = Category(name="Beverages", description="Soft drinks, juices, and water")
    snacks = Category(name="Snacks", description="Chips, biscuits, and chocolates")
    electronics = Category(name="Electronics", description="Batteries, chargers, and accessories")
    db.add(beverages)
    db.add(snacks)
    db.add(electronics)
    db.commit()
    db.refresh(beverages)
    db.refresh(snacks)
    db.refresh(electronics)

    # 3. Create Products and initial Inventory
    products_to_create = [
        # Beverages
        {
            "name": "Coca Cola 500ml",
            "sku": "BEV-COKE-500",
            "barcode": "884912017204",
            "description": "Chilled Coca Cola soft drink",
            "category_id": beverages.id,
            "unit": "pcs",
            "cost_price": 0.40,
            "selling_price": 0.99,
            "tax_rate": 0.05,
            "reorder_level": 20,
            "quantity": 100
        },
        {
            "name": "Mineral Water 1L",
            "sku": "BEV-WAT-1L",
            "barcode": "884912017211",
            "description": "Pure drinking mineral water",
            "category_id": beverages.id,
            "unit": "pcs",
            "cost_price": 0.20,
            "selling_price": 0.50,
            "tax_rate": 0.00,
            "reorder_level": 15,
            "quantity": 150
        },
        # Snacks
        {
            "name": "Potato Chips Salted",
            "sku": "SNA-CHIP-SAL",
            "barcode": "884912017228",
            "description": "Crispy salted potato chips",
            "category_id": snacks.id,
            "unit": "pcs",
            "cost_price": 0.60,
            "selling_price": 1.49,
            "tax_rate": 0.08,
            "reorder_level": 25,
            "quantity": 80
        },
        {
            "name": "Chocolate Bar Milk",
            "sku": "SNA-CHOC-MLK",
            "barcode": "884912017235",
            "description": "Smooth milk chocolate bar",
            "category_id": snacks.id,
            "unit": "pcs",
            "cost_price": 0.80,
            "selling_price": 1.99,
            "tax_rate": 0.08,
            "reorder_level": 10,
            "quantity": 50
        },
        # Electronics
        {
            "name": "AA Alkaline Batteries 4-Pack",
            "sku": "ELE-BAT-AA4",
            "barcode": "884912017242",
            "description": "Long lasting AA batteries",
            "category_id": electronics.id,
            "unit": "pack",
            "cost_price": 1.50,
            "selling_price": 3.99,
            "tax_rate": 0.10,
            "reorder_level": 5,
            "quantity": 30
        },
        {
            "name": "USB-C Charging Cable",
            "sku": "ELE-CBL-USBC",
            "barcode": "884912017259",
            "description": "Fast charging braided USB-C cable",
            "category_id": electronics.id,
            "unit": "pcs",
            "cost_price": 2.00,
            "selling_price": 5.99,
            "tax_rate": 0.10,
            "reorder_level": 5,
            "quantity": 25
        }
    ]

    for p_data in products_to_create:
        qty = p_data.pop("quantity")
        p = Product(**p_data)
        db.add(p)
        db.flush()
        inv = InventoryItem(product_id=p.id, quantity=qty)
        db.add(inv)

    db.commit()
    print("Database seeding completed.")
