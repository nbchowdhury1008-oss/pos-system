from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.deps import get_current_user, require_role
from app.core.security import get_password_hash
from app.models.models import User
from app.schemas.schemas import (
    LoginRequest, TokenResponse, RefreshRequest,
    UserCreate, UserUpdate, UserResponse, PasswordReset
)
from app.services.auth_service import authenticate_user, generate_tokens, refresh_access_token, create_user
from app.services.pos_service import create_audit_log
from typing import List

router = APIRouter(prefix="/auth", tags=["auth"])
users_router = APIRouter(prefix="/users", tags=["users"])

@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = authenticate_user(db, data.email, data.password)
    tokens = generate_tokens(user)
    create_audit_log(db, user.id, "LOGIN", "user", user.id)
    return tokens

@router.post("/refresh", response_model=TokenResponse)
def refresh(data: RefreshRequest, db: Session = Depends(get_db)):
    return refresh_access_token(db, data.refresh_token)

@router.post("/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    create_audit_log(db, current_user.id, "LOGOUT", "user", current_user.id)
    return {"message": "Logged out successfully"}

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# ── User CRUD ──────────────────────────────────────────────────

@users_router.post("", response_model=UserResponse, status_code=201)
def create_new_user(
    data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    user = create_user(db, data)
    create_audit_log(db, current_user.id, "CREATE_USER", "user", user.id, f"Created user {user.email}")
    return user

@users_router.get("", response_model=List[UserResponse])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager"))
):
    return db.query(User).all()

@users_router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "manager"))
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@users_router.patch("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(user, key, val)
    db.commit()
    db.refresh(user)
    create_audit_log(db, current_user.id, "UPDATE_USER", "user", user.id)
    return user

@users_router.patch("/{user_id}/deactivate", response_model=UserResponse)
def deactivate_user(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.status = "inactive"
    db.commit()
    db.refresh(user)
    create_audit_log(db, current_user.id, "DEACTIVATE_USER", "user", user.id)
    return user

@users_router.patch("/{user_id}/reset-password")
def reset_password(
    user_id: str,
    data: PasswordReset,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin"))
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.hashed_password = get_password_hash(data.new_password)
    user.failed_login_attempts = 0
    if user.status == "locked":
        user.status = "active"
    db.commit()
    create_audit_log(db, current_user.id, "RESET_PASSWORD", "user", user.id)
    return {"message": "Password reset successfully"}
