from app.core.security import get_password_hash
from app.core.database import SessionLocal
from app.models.models import User

db = SessionLocal()
try:
    user = User(
        email='admin@example.com',
        username='admin',
        hashed_password=get_password_hash('admin123'),
        full_name='Admin User',
        status='active',
        role='admin'
    )
    db.add(user)
    db.commit()
    print('Admin user created successfully.')
except Exception as e:
    print(f'Error: {e}')
finally:
    db.close()
