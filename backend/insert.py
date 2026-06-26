import sqlite3
import uuid
from datetime import datetime

c = sqlite3.connect('pos_dev.db')
id_val = str(uuid.uuid4())
date_val = datetime.now().isoformat()
c.execute(
    "INSERT INTO users (id, email, username, full_name, hashed_password, role, status, failed_login_attempts, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    (id_val, 'admin@example.com', 'admin', 'Admin User', '$2b$12$XGFurFX/iie5hrUvDI.pSu2xkrPVbFbT5fYYkIicaFPPOOjKAqgRi', 'admin', 'active', 0, date_val, date_val)
)
c.commit()
print('Admin user inserted successfully.')
