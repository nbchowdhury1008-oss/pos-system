"""Reset the admin user: clear failed attempts, reset hash, ensure status=active."""
import sqlite3
import bcrypt

db = sqlite3.connect('pos_dev.db')

# Generate a fresh hash
password = b'admin123'
hashed = bcrypt.hashpw(password, bcrypt.gensalt()).decode('utf-8')

# Verify it works before writing
assert bcrypt.checkpw(password, hashed.encode('utf-8')), "Hash verification failed!"
print(f"Generated hash: {hashed[:30]}...")
print(f"Verification: PASS")

# Update the existing user
db.execute(
    "UPDATE users SET hashed_password = ?, status = 'active', failed_login_attempts = 0 WHERE email = 'admin@example.com'",
    (hashed,)
)
rows_affected = db.execute("SELECT changes()").fetchone()[0]
print(f"Rows updated: {rows_affected}")

if rows_affected == 0:
    print("No admin user found, inserting one...")
    import uuid
    from datetime import datetime
    db.execute(
        "INSERT INTO users (id, email, username, full_name, hashed_password, role, status, failed_login_attempts, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (str(uuid.uuid4()), 'admin@example.com', 'admin', 'Admin User', hashed, 'admin', 'active', 0, datetime.now().isoformat(), datetime.now().isoformat())
    )

db.commit()
db.close()
print("Done! Login with admin@example.com / admin123")
