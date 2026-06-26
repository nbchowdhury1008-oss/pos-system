import sys
import os

# Add the backend directory to sys.path so we can import from app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal
from app.models.models import Category, Product, InventoryItem

def generate_products():
    db = SessionLocal()
    try:
        # Get existing categories or create them
        categories = db.query(Category).all()
        if not categories:
            print("No categories found. Adding defaults...")
            db.add(Category(name="Produce", description="Fresh fruits and vegetables"))
            db.add(Category(name="Dairy", description="Milk, cheese, yogurt"))
            db.add(Category(name="Bakery", description="Bread, pastries"))
            db.commit()
            categories = db.query(Category).all()

        cat_map = {c.name.lower(): c.id for c in categories}
        produce_id = cat_map.get("produce") or categories[0].id
        dairy_id = cat_map.get("dairy") or categories[0].id
        bakery_id = cat_map.get("bakery") or categories[0].id
        beverages_id = cat_map.get("beverages") or categories[0].id
        snacks_id = cat_map.get("snacks") or categories[0].id

        more_products = [
            {"name": "Apple Gala", "sku": "PRD-APP-GAL", "barcode": "884912017300", "description": "Fresh Gala Apples", "category_id": produce_id, "cost_price": 0.30, "selling_price": 0.89, "tax_rate": 0.00, "quantity": 200},
            {"name": "Banana Cavendish", "sku": "PRD-BAN-CAV", "barcode": "884912017301", "description": "Fresh yellow bananas", "category_id": produce_id, "cost_price": 0.20, "selling_price": 0.59, "tax_rate": 0.00, "quantity": 150},
            {"name": "Whole Milk 1 Gallon", "sku": "DAI-MIL-WHL", "barcode": "884912017302", "description": "Fresh whole milk", "category_id": dairy_id, "cost_price": 2.50, "selling_price": 3.99, "tax_rate": 0.02, "quantity": 50},
            {"name": "Cheddar Cheese 8oz", "sku": "DAI-CHE-CHD", "barcode": "884912017303", "description": "Sharp cheddar block", "category_id": dairy_id, "cost_price": 1.50, "selling_price": 2.99, "tax_rate": 0.02, "quantity": 40},
            {"name": "Sourdough Bread Loaf", "sku": "BAK-BRE-SOU", "barcode": "884912017304", "description": "Fresh baked sourdough", "category_id": bakery_id, "cost_price": 1.00, "selling_price": 4.50, "tax_rate": 0.05, "quantity": 20},
            {"name": "Croissant 4-Pack", "sku": "BAK-CRO-4PK", "barcode": "884912017305", "description": "Butter croissants", "category_id": bakery_id, "cost_price": 2.00, "selling_price": 5.99, "tax_rate": 0.05, "quantity": 15},
            {"name": "Orange Juice 64oz", "sku": "BEV-JUI-ORG", "barcode": "884912017306", "description": "100% orange juice", "category_id": beverages_id, "cost_price": 3.00, "selling_price": 4.99, "tax_rate": 0.05, "quantity": 60},
            {"name": "Iced Tea Lemon 1L", "sku": "BEV-TEA-LEM", "barcode": "884912017307", "description": "Sweet lemon iced tea", "category_id": beverages_id, "cost_price": 0.80, "selling_price": 1.99, "tax_rate": 0.05, "quantity": 80},
            {"name": "Pretzels 16oz", "sku": "SNA-PRZ-16O", "barcode": "884912017308", "description": "Twisted salted pretzels", "category_id": snacks_id, "cost_price": 1.20, "selling_price": 3.49, "tax_rate": 0.08, "quantity": 45},
            {"name": "Mixed Nuts 10oz", "sku": "SNA-NUT-MIX", "barcode": "884912017309", "description": "Roasted mixed nuts", "category_id": snacks_id, "cost_price": 4.00, "selling_price": 7.99, "tax_rate": 0.08, "quantity": 30},
            {"name": "Green Tea Bags 50ct", "sku": "BEV-TEA-GRN", "barcode": "884912017310", "description": "Organic green tea bags", "category_id": beverages_id, "cost_price": 2.50, "selling_price": 5.49, "tax_rate": 0.05, "quantity": 40},
            {"name": "Greek Yogurt Vanilla", "sku": "DAI-YOG-VAN", "barcode": "884912017311", "description": "Non-fat greek yogurt", "category_id": dairy_id, "cost_price": 0.60, "selling_price": 1.29, "tax_rate": 0.02, "quantity": 100},
            {"name": "Red Bull 8oz", "sku": "BEV-NRG-RB8", "barcode": "884912017312", "description": "Energy drink original", "category_id": beverages_id, "cost_price": 1.50, "selling_price": 2.99, "tax_rate": 0.10, "quantity": 120},
            {"name": "Doritos Nacho Cheese", "sku": "SNA-CHP-DNC", "barcode": "884912017313", "description": "Tortilla chips 9oz", "category_id": snacks_id, "cost_price": 2.20, "selling_price": 4.29, "tax_rate": 0.08, "quantity": 65},
            {"name": "Oreo Cookies 14oz", "sku": "SNA-CKI-ORE", "barcode": "884912017314", "description": "Chocolate sandwich cookies", "category_id": snacks_id, "cost_price": 1.80, "selling_price": 3.99, "tax_rate": 0.08, "quantity": 55},
        ]

        added_count = 0
        for p_data in more_products:
            # Check if exists
            exists = db.query(Product).filter(Product.barcode == p_data['barcode']).first()
            if not exists:
                qty = p_data.pop("quantity")
                p = Product(**p_data, unit="pcs", reorder_level=10)
                db.add(p)
                db.flush()
                inv = InventoryItem(product_id=p.id, quantity=qty)
                db.add(inv)
                added_count += 1
            
        db.commit()
        print(f"Added {added_count} new products successfully!")
        
    except Exception as e:
        print(f"Error seeding products: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    generate_products()
