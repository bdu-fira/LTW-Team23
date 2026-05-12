from fastapi import FastAPI, Form, Body, File, UploadFile, Request
import socketio

from fastapi.staticfiles import StaticFiles

import os
import mysql.connector
import unicodedata
import re
import sys
import io
import random

import datetime
import httpx
import string

from decimal import Decimal
from pydantic import BaseModel
from typing import List, Optional

# ==================== SECURITY: JWT + BCRYPT ====================
try:
    from passlib.context import CryptContext
    from jose import jwt
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    JWT_SECRET = os.environ.get("JWT_SECRET", "fastfood_super_secret_key_2026")
    JWT_ALGORITHM = "HS256"
    JWT_EXPIRE_MINUTES = 60 * 24  # 24 hours
    SECURITY_ENABLED = True
    print("[SECURITY] bcrypt + JWT enabled")
except ImportError:
    SECURITY_ENABLED = False
    print("[SECURITY] passlib/jose not installed, running in plain mode")

# ==================== RATE LIMITING ====================
try:
    from slowapi import Limiter
    from slowapi.util import get_remote_address

    limiter = Limiter(key_func=get_remote_address)
    RATE_LIMIT_ENABLED = True
    print("[RATE LIMIT] slowapi enabled")
except ImportError:
    RATE_LIMIT_ENABLED = False
    limiter = None
    print("[RATE LIMIT] slowapi not installed")

# OTP store tạm thời (production nên dùng Redis)
_otp_store = {}  # {email: {otp, expires_at}}

def hash_password(password: str) -> str:
    if SECURITY_ENABLED:
        return pwd_context.hash(password)
    return password

def verify_password(plain: str, hashed: str) -> bool:
    if not SECURITY_ENABLED:
        return plain == hashed
    # Tương thích ngược: kiểm tra plaintext trước
    if plain == hashed:
        return True
    try:
        return pwd_context.verify(plain, hashed)
    except Exception:
        return False

def create_jwt_token(user_id: int, username: str, role: str) -> str:
    if not SECURITY_ENABLED:
        return f"mock_token_{user_id}"
    payload = {
        "sub": str(user_id),
        "username": username,
        "role": role,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(minutes=JWT_EXPIRE_MINUTES)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def convert_types(data):
    for key, value in data.items():
        if isinstance(value, Decimal):
            data[key] = float(value)
        elif isinstance(value, (datetime.datetime, datetime.date)):
            data[key] = str(value)
    return data

# Fix encoding cho console
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# ==================== KHỞI TẠO DATABASE ====================
def get_raw_connection(database=None):
    errors = []
    for host in ["127.0.0.1", "localhost"]:
        params = {
            "host": host,
            "user": "root",
            "password": "",
            "port": 3306,
            "auth_plugin": 'mysql_native_password',
            "connect_timeout": 5
        }
        if database:
            params["database"] = database
        try:
            return mysql.connector.connect(**params)
        except Exception as e:
            errors.append(f"{host}: {str(e)}")
    
    raise Exception(f"Khong the ket noi toi MySQL. Chi tiet: {'; '.join(errors)}")

def ensure_database_exists():
    try:
        db = get_raw_connection()
        cursor = db.cursor()
        cursor.execute("CREATE DATABASE IF NOT EXISTS database_shop")
        cursor.close()
        db.close()
    except Exception as e:
        print(f"Lỗi kiểm tra/tạo database: {e}")

def migrate_passwords():
    ensure_database_exists()
    try:
        db = get_raw_connection("database_shop")
        cursor = db.cursor()
        cursor.execute("UPDATE users SET password = '123456' WHERE CHAR_LENGTH(password) > 20 OR password IS NULL")
        db.commit()
        print(f"Đã cập nhật {cursor.rowcount} tài khoản sang mật khẩu chữ thường 123456.")
        cursor.close()
        db.close()
    except Exception as e:
        print(f"Lỗi cập nhật mật khẩu: {e}")

migrate_passwords()

def setup_database():
    ensure_database_exists()
    try:
        db = get_raw_connection("database_shop")
        cursor = db.cursor()
        
        # 1. Tạo bảng cart_items
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS cart_items (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                product_id INT NOT NULL,
                quantity INT DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY unique_user_product (user_id, product_id)
            )
        """)
        
        # 2. Tạo bảng promotions (Khuyến mãi)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS promotions (
                promo_id INT AUTO_INCREMENT PRIMARY KEY,
                promo_code VARCHAR(50) NOT NULL UNIQUE,
                discount_type ENUM('percentage', 'fixed') NOT NULL,
                discount_value DECIMAL(10, 2) NOT NULL,
                min_order_amount DECIMAL(10, 2) DEFAULT 0,
                max_discount_amount DECIMAL(10, 2),
                description TEXT,
                expiry_date DATETIME,
                target_type ENUM('all', 'category', 'product') DEFAULT 'all',
                target_ids TEXT,
                is_active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # 3. Tạo bảng reviews (Đánh giá)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS reviews (
                review_id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                product_id INT NOT NULL,
                rating INT NOT NULL,
                comment TEXT,
                status ENUM('pending','approved','rejected') DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # 4. Tạo bảng review_replies (Phản hồi đánh giá)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS review_replies (
                reply_id INT AUTO_INCREMENT PRIMARY KEY,
                review_id INT NOT NULL,
                user_id INT NOT NULL,
                reply_text TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # 5. Cập nhật bảng users
        cursor.execute("SHOW TABLES LIKE 'users'")
        if not cursor.fetchone():
            print("Cảnh báo: Bảng 'users' chưa tồn tại.")
        else:
            # Thêm các cột nếu chưa có
            for col, definition in [
                ('google_id', 'VARCHAR(255) NULL AFTER email'),
                ('facebook_id', 'VARCHAR(255) NULL AFTER google_id'),
                ('avatar_url', 'TEXT NULL AFTER address'),
            ]:
                cursor.execute(f"SHOW COLUMNS FROM users LIKE '{col}'")
                if not cursor.fetchone():
                    try:
                        cursor.execute(f"ALTER TABLE users ADD COLUMN {col} {definition}")
                        print(f"Đã thêm cột {col} vào bảng users.")
                    except Exception:
                        cursor.execute(f"ALTER TABLE users ADD COLUMN {col} VARCHAR(255) NULL")

        # 6. Thêm cột status vào bảng reviews nếu chưa có
        cursor.execute("SHOW TABLES LIKE 'reviews'")
        if cursor.fetchone():
            cursor.execute("SHOW COLUMNS FROM reviews LIKE 'status'")
            if not cursor.fetchone():
                cursor.execute("ALTER TABLE reviews ADD COLUMN status ENUM('pending','approved','rejected') DEFAULT 'pending' AFTER comment")
                print("Đã thêm cột status vào bảng reviews.")

        # 7. Tạo bảng user_addresses (SCRUM-26)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS user_addresses (
                address_id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                recipient_name VARCHAR(255) NOT NULL,
                phone_number VARCHAR(20) NOT NULL,
                street_address TEXT NOT NULL,
                city VARCHAR(100) NOT NULL,
                is_default TINYINT(1) DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
            )
        """)

        # 8. Cập nhật bảng orders (SCRUM-43, 44, 45, 46)
        cursor.execute("SHOW TABLES LIKE 'orders'")
        if cursor.fetchone():
            for col_name, col_sql in [
                ('applied_promo',     "ALTER TABLE orders ADD COLUMN applied_promo VARCHAR(50) NULL"),
                ('payment_method',    "ALTER TABLE orders ADD COLUMN payment_method VARCHAR(50) DEFAULT 'cod'"),
                ('payment_proof_url', "ALTER TABLE orders ADD COLUMN payment_proof_url TEXT NULL"),
                ('payment_status',    "ALTER TABLE orders ADD COLUMN payment_status INT DEFAULT 0 COMMENT '0:Chua thanh toan,1:Cho xac nhan,2:Da thanh toan,3:Khong hop le'"),
            ]:
                cursor.execute(f"SHOW COLUMNS FROM orders LIKE '{col_name}'")
                if not cursor.fetchone():
                    try:
                        cursor.execute(col_sql)
                        print(f"Đã thêm cột {col_name} vào bảng orders.")
                    except Exception as ce:
                        print(f"Cột {col_name} đã tồn tại hoặc lỗi: {ce}")
            # SCRUM-46: Index cho payment_status
            try:
                cursor.execute("CREATE INDEX idx_payment_status ON orders(payment_status)")
                print("Đã tạo index idx_payment_status.")
            except Exception:
                pass  # Index đã tồn tại

        # 9. Tạo bảng notifications (Thông báo)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS notifications (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                order_id INT,
                message TEXT NOT NULL,
                status ENUM('unread', 'read') DEFAULT 'unread',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
            )
        """)

        # 10. SCRUM-65: Thêm cột cancel_reason, cancelled_by vào bảng orders
        cursor.execute("SHOW TABLES LIKE 'orders'")
        if cursor.fetchone():
            for col_name, col_sql in [
                ('cancel_reason',  "ALTER TABLE orders ADD COLUMN cancel_reason TEXT NULL COMMENT 'Lý do hủy đơn'"),
                ('cancelled_by',   "ALTER TABLE orders ADD COLUMN cancelled_by VARCHAR(20) NULL COMMENT 'admin/customer'"),
            ]:
                cursor.execute(f"SHOW COLUMNS FROM orders LIKE '{col_name}'")
                if not cursor.fetchone():
                    cursor.execute(col_sql)
                    print(f"[SCRUM-65] Đã thêm cột {col_name} vào bảng orders.")

        # 11. SCRUM-73: Thêm cột last_login, auth_provider vào bảng users
        cursor.execute("SHOW TABLES LIKE 'users'")
        if cursor.fetchone():
            for col_name, col_sql in [
                ('last_login',    "ALTER TABLE users ADD COLUMN last_login DATETIME NULL COMMENT 'Lần đăng nhập cuối'"),
                ('auth_provider', "ALTER TABLE users ADD COLUMN auth_provider VARCHAR(20) DEFAULT 'local' COMMENT 'local/google/facebook'"),
            ]:
                cursor.execute(f"SHOW COLUMNS FROM users LIKE '{col_name}'")
                if not cursor.fetchone():
                    cursor.execute(col_sql)
                    print(f"[SCRUM-73] Đã thêm cột {col_name} vào bảng users.")

        # 12. SCRUM-74: Tạo index tối ưu truy vấn email/username
        for idx_name, idx_sql in [
            ('idx_users_email',    "CREATE INDEX idx_users_email ON users(email)"),
            ('idx_users_username', "CREATE INDEX idx_users_username ON users(username)"),
        ]:
            try:
                cursor.execute(idx_sql)
                print(f"[SCRUM-74] Đã tạo index {idx_name}.")
            except Exception:
                pass  # Index đã tồn tại

        # 13. SCRUM-66: Tạo bảng order_status_logs (lịch sử trạng thái)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS order_status_logs (
                log_id INT AUTO_INCREMENT PRIMARY KEY,
                order_id INT NOT NULL,
                old_status VARCHAR(50),
                new_status VARCHAR(50) NOT NULL,
                changed_by VARCHAR(20) DEFAULT 'system' COMMENT 'admin/customer/system',
                note TEXT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        db.commit()
        print("Hệ thống database đã được kiểm tra và khởi tạo đầy đủ.")
        cursor.close()
        db.close()
    except Exception as e:
        print(f"Lỗi khởi tạo database: {e}")

setup_database()

def get_db():
    return get_raw_connection("database_shop")

app = FastAPI()

# ==================== SOCKET.IO SETUP ====================
sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins='*',
    logger=True,
    engineio_logger=True
)


# ==================== CORS CONFIG (NUCLEAR VERSION) ====================
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

class CustomCORSMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        # Xu ly OPTIONS request rieng biet
        if request.method == "OPTIONS":
            response = Response()
            origin = request.headers.get("Origin")
            if origin:
                response.headers["Access-Control-Allow-Origin"] = origin
                response.headers["Access-Control-Allow-Credentials"] = "true"
                response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
                response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, ngrok-skip-browser-warning, Accept"
                response.headers["Access-Control-Max-Age"] = "86400"
            return response
            
        # Xu ly cac request khac
        response = await call_next(request)
        origin = request.headers.get("Origin")
        if origin:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
            response.headers["Access-Control-Allow-Methods"] = "*"
            response.headers["Access-Control-Allow-Headers"] = "*"
        return response

app.add_middleware(CustomCORSMiddleware)

# Dictionary hình ảnh mẫu cho từng danh mục
CATEGORY_IMAGES = {
    1: [
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600',
        'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600',
        'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600',
        'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600'
    ],
    2: [
        'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600',
        'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=600',
        'https://images.unsplash.com/photo-1606728035253-49e8a23146de?w=600'
    ],
    3: [
        'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=600',
        'https://images.unsplash.com/photo-1585109649138-1d2db89588c6?w=600'
    ],
    4: [
        'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=600',
        'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600',
        'https://images.unsplash.com/photo-1546039907-7fa05f864c02?w=600'
    ],
    5: ['https://images.unsplash.com/photo-1551248429-40975aa4de74?w=600'],
    6: [
        'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600',
        'https://images.unsplash.com/photo-1568571780763-927d2559164b?w=600'
    ],
    7: ['https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=600']
}

def normalize_vietnamese(text):
    if text is None:
        return ""
    if not isinstance(text, str):
        return str(text)
    try:
        text = unicodedata.normalize('NFC', text)
    except Exception as e:
        print(f"Lỗi normalize: {e}")
    return text.strip()

@app.get("/test")
def test():
    return {"message": "API is working", "status": "ok"}

# ==========================================================

class VoucherCreateSchema(BaseModel):
    promo_code: str
    discount_type: str
    discount_value: float
    min_order_amount: Optional[float] = 0.0
    description: Optional[str] = ""
    target_type: Optional[str] = "all"
    target_ids: Optional[str] = ""

class ReviewReplyRequest(BaseModel):
    user_id: int
    reply_text: str

# ==================== API ĐĂNG NHẬP (SCRUM-70: bcrypt+JWT, SCRUM-71: Rate Limit) ====================
@app.post("/login")
async def login(request: Request, username: str = Form(...), password: str = Form(...)):
    # SCRUM-71: Rate limit check thủ công (5 req/phút per IP)
    if RATE_LIMIT_ENABLED:
        try:
            await limiter._check_request_limit(request, "5/minute", request.url.path)
        except Exception:
            return {"error": "Quá nhiều lần đăng nhập. Vui lòng thử lại sau 1 phút."}
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT * FROM users WHERE username=%s OR email=%s", (username, username))
        user = cursor.fetchone()
        
        if not user or not verify_password(password, user["password"]):
            cursor.close(); db.close()
            return {"error": "Thông tin đăng nhập không chính xác"}
        
        # SCRUM-73: Cập nhật last_login
        try:
            cursor.execute("UPDATE users SET last_login = NOW() WHERE user_id = %s", (user["user_id"],))
            db.commit()
        except Exception:
            pass
        
        cursor.close(); db.close()
        full_name = normalize_vietnamese(user["full_name"])
        # SCRUM-70: Tạo JWT token
        token = create_jwt_token(user["user_id"], user["username"], user["role"])
        return {
            "success": True,
            "token": token,
            "user": {
                "id": user["user_id"], "username": user["username"], "email": user["email"],
                "full_name": full_name, "role": user["role"],
                "phone": user.get("phone", ""),
                "address": user.get("address", ""),
                "avatar": user.get("avatar_url") or f"https://ui-avatars.com/api/?name={full_name}&background=ef4444&color=fff&length=2&font-size=0.5&bold=true"
            }
        }
    except Exception as e:
        return {"error": str(e)}

# ==================== API ĐĂNG KÝ (SCRUM-70: hash password, SCRUM-73: auth_provider) ====================
@app.post("/register")
def register(
    username: str = Form(...), password: str = Form(...), email: str = Form(...),
    full_name: str = Form(...), phone: str = Form(None), address: str = Form(None)
):
    try:
        # Validate cơ bản
        if len(password) < 6:
            return {"error": "Mật khẩu phải có ít nhất 6 ký tự"}
        if not re.match(r'^[^@]+@[^@]+\.[^@]+$', email):
            return {"error": "Email không hợp lệ"}
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT user_id FROM users WHERE username=%s OR email=%s", (username, email))
        if cursor.fetchone():
            return {"error": "Tên đăng nhập hoặc email đã tồn tại"}
        # SCRUM-70: Hash mật khẩu trước khi lưu
        hashed_pw = hash_password(password)
        cursor.execute(
            "INSERT INTO users (username, password, email, full_name, phone, address, role, auth_provider) VALUES (%s, %s, %s, %s, %s, %s, 'customer', 'local')",
            (username, hashed_pw, email, full_name, phone, address)
        )
        db.commit()
        user_id = cursor.lastrowid
        cursor.close(); db.close()
        return {"success": True, "user_id": user_id}
    except Exception as e:
        return {"error": str(e)}

# ==================== API SẢN PHẨM ====================
@app.get("/products")
def get_products():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT p.*, c.category_name FROM products p LEFT JOIN categories c ON p.category_id = c.category_id WHERE p.is_available = 1")
        products = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(p) for p in products]
    except Exception as e:
        return {"error": str(e)}

@app.get("/categories")
def get_categories():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT * FROM categories WHERE is_active = 1")
        categories = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(c) for c in categories]
    except Exception as e:
        return {"error": str(e)}

# ==================== API GIỎ HÀNG ====================
class CartItemSync(BaseModel):
    product_id: int
    quantity: int

class CartSyncRequest(BaseModel):
    user_id: int
    items: List[CartItemSync]

@app.post("/cart/sync")
def sync_cart(data: CartSyncRequest):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("DELETE FROM cart_items WHERE user_id = %s", (data.user_id,))
        if data.items:
            values = [(data.user_id, item.product_id, item.quantity) for item in data.items]
            cursor.executemany("INSERT INTO cart_items (user_id, product_id, quantity) VALUES (%s, %s, %s)", values)
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.get("/cart/{user_id}")
def get_cart(user_id: int):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT c.product_id as id, c.quantity, p.product_name as name, 
                   COALESCE(p.discount_price, p.price) as price, p.image_url as image, p.category_id
            FROM cart_items c
            JOIN products p ON c.product_id = p.product_id
            WHERE c.user_id = %s
        """, (user_id,))
        items = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(item) for item in items]
    except Exception as e:
        return {"error": str(e)}

# ==================== API TÌM KIẾM & DANH MỤC ====================
@app.get("/products/featured")
def get_featured_products():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT p.*, c.category_name FROM products p LEFT JOIN categories c ON p.category_id = c.category_id WHERE p.is_featured=1 AND p.is_available=1 LIMIT 8")
        products = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(p) for p in products]
    except Exception as e:
        return {"error": str(e)}

@app.get("/products/search")
def search_products(keyword: str):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT p.*, c.category_name FROM products p LEFT JOIN categories c ON p.category_id = c.category_id WHERE (p.product_name LIKE %s OR p.description LIKE %s) AND p.is_available=1", (f"%{keyword}%", f"%{keyword}%"))
        products = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(p) for p in products]
    except Exception as e:
        return {"error": str(e)}

@app.get("/products/category/{category_id}")
def get_products_by_category(category_id: int):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT p.*, c.category_name FROM products p LEFT JOIN categories c ON p.category_id = c.category_id WHERE p.category_id=%s AND p.is_available=1", (category_id,))
        products = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(p) for p in products]
    except Exception as e:
        return {"error": str(e)}

@app.get("/products/{product_id}")
def get_product(product_id: int):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT p.*, c.category_name FROM products p LEFT JOIN categories c ON p.category_id = c.category_id WHERE p.product_id = %s", (product_id,))
        product = cursor.fetchone()
        cursor.close()
        db.close()
        return convert_types(product) if product else {"error": "Không tìm thấy"}
    except Exception as e:
        return {"error": str(e)}

# ==================== HỆ THỐNG ĐÁNH GIÁ (REVIEWS) ====================
@app.get("/products/{product_id}/reviews")
def get_product_reviews(product_id: int):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        # Fetch approved reviews
        cursor.execute("""
            SELECT r.*, u.full_name, u.avatar_url 
            FROM reviews r 
            JOIN users u ON r.user_id = u.user_id 
            WHERE r.product_id = %s AND r.status = 'approved'
            ORDER BY r.created_at DESC
        """, (product_id,))
        reviews = cursor.fetchall()
        
        result = []
        for rv in reviews:
            rv_data = convert_types(dict(rv))
            # Fetch threaded replies from review_replies table
            cursor.execute("""
                SELECT rr.*, u.full_name, u.avatar_url 
                FROM review_replies rr
                JOIN users u ON rr.user_id = u.user_id
                WHERE rr.review_id = %s
                ORDER BY rr.created_at ASC
            """, (rv_data['review_id'],))
            replies = cursor.fetchall()
            rv_data['replies'] = [convert_types(dict(rp)) for rp in replies]
            result.append(rv_data)
        
        cursor.close()
        db.close()
        return result
    except Exception as e:
        return {"error": str(e)}

@app.post("/reviews/{review_id}/reply")
def submit_user_reply(review_id: int, data: ReviewReplyRequest):
    print(f"[DEBUG] Nhan phan hoi cho review {review_id}: {data.reply_text} tu user {data.user_id}")
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("""
            INSERT INTO review_replies (review_id, user_id, reply_text) 
            VALUES (%s, %s, %s)
        """, (review_id, data.user_id, data.reply_text))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        print(f"[ERROR] Loi khi luu phan hoi: {e}")
        return {"error": str(e)}

@app.post("/products/{product_id}/reviews")
def create_product_review(product_id: int, user_id: int = Form(...), rating: int = Form(...), comment: str = Form(None)):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("INSERT INTO reviews (user_id, product_id, rating, comment, status) VALUES (%s, %s, %s, %s, 'pending')", (user_id, product_id, rating, comment))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True, "message": "Đánh giá đã được gửi, đang chờ phê duyệt"}
    except Exception as e:
        return {"error": str(e)}

# ==================== KHUYẾN MÃI (PROMOTIONS) ====================
class PromoValidateRequest(BaseModel):
    promo_code: str
    order_amount: float
    cart_items: Optional[List[dict]] = []

@app.get("/promotions")
def get_promotions():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT * FROM promotions WHERE is_active = 1 AND (expiry_date IS NULL OR expiry_date > NOW())")
        promos = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(dict(p)) for p in promos]
    except Exception as e:
        return {"error": str(e)}

@app.post("/promotions/validate")
def validate_promo(data: PromoValidateRequest):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT * FROM promotions WHERE promo_code = %s AND is_active = 1 AND (expiry_date IS NULL OR expiry_date > NOW())", (data.promo_code,))
        promo = cursor.fetchone()
        cursor.close()
        db.close()
        
        if not promo:
            return {"error": "Mã giảm giá không hợp lệ hoặc đã hết hạn"}
        
        if data.order_amount < float(promo["min_order_amount"]):
            return {"error": f"Đơn hàng tối thiểu {int(promo['min_order_amount']):,}đ để áp dụng mã này"}
            
        target_type = promo.get("target_type", "all")
        target_ids = []
        if promo.get("target_ids"):
            target_ids = [id.strip() for id in promo["target_ids"].split(",") if id.strip()]

        eligible_amount = 0
        if target_type == "all":
            eligible_amount = data.order_amount
        else:
            for item in data.cart_items:
                item_price = float(item.get("price", 0))
                item_qty = int(item.get("quantity", 1))
                if target_type == "product" and str(item.get("id")) in target_ids:
                    eligible_amount += item_price * item_qty
                elif target_type == "category" and str(item.get("category_id")) in target_ids:
                    eligible_amount += item_price * item_qty
            
            if eligible_amount == 0:
                return {"error": "Mã này không áp dụng cho các sản phẩm bạn chọn"}

        discount = 0
        if promo["discount_type"] == "percentage":
            discount = eligible_amount * (float(promo["discount_value"]) / 100)
            if promo["max_discount_amount"] and discount > float(promo["max_discount_amount"]):
                discount = float(promo["max_discount_amount"])
        else:
            discount = float(promo["discount_value"])
            if discount > eligible_amount: discount = eligible_amount
            
        return {"success": True, "discount_amount": discount, "promo_code": data.promo_code}
    except Exception as e:
        return {"error": str(e)}

# ==================== ĐƠN HÀNG (CHECKOUT) ====================
class OrderItemSchema(BaseModel):
    product_id: int
    quantity: int
    price: float

class CheckoutRequest(BaseModel):
    user_id: int
    items: List[OrderItemSchema]
    total_amount: float
    discount_amount: Optional[float] = 0.0
    shipping_fee: Optional[float] = 15000.0
    delivery_address: Optional[str] = ""
    notes: Optional[str] = ""
    promo_code: Optional[str] = None
    payment_method: Optional[str] = "cod"

@app.post("/checkout")
async def checkout_order(data: CheckoutRequest):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        now = datetime.datetime.now()
        order_number = f"ORD-{now.strftime('%Y%m%d')}-{random.randint(1000, 9999)}"
        
        # Tinh toan final_amount: Tong (da tru giam gia) + Phi ship
        # Thuong total_amount truyen tu frontend da la con so cuoi cung, nhung de chac chan ta tinh lai
        final_amt = data.total_amount
        
        cursor.execute("""
            INSERT INTO orders (
                user_id, order_number, total_amount, discount_amount, final_amount, 
                order_status, notes, applied_promo, payment_method, delivery_fee, delivery_address
            ) 
            VALUES (%s, %s, %s, %s, %s, 'pending', %s, %s, %s, %s, %s)
        """, (
            data.user_id, order_number, data.total_amount + data.discount_amount - data.shipping_fee, 
            data.discount_amount, final_amt, data.notes, data.promo_code, 
            data.payment_method, data.shipping_fee, data.delivery_address
        ))
        
        order_id = cursor.lastrowid
        for item in data.items:
            cursor.execute("UPDATE products SET stock_quantity = stock_quantity - %s WHERE product_id = %s", (item.quantity, item.product_id))
            cursor.execute("INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES (%s, %s, %s, %s)", (order_id, item.product_id, item.quantity, item.price))
            
        # --- THÔNG BÁO ---
        # 1. Thông báo cho Khách hàng
        customer_msg = f"Đơn hàng {order_number} của bạn đã được đặt thành công!"
        cursor.execute("INSERT INTO notifications (user_id, order_id, message, status) VALUES (%s, %s, %s, 'unread')", 
                       (data.user_id, order_id, customer_msg))
        customer_notif_id = cursor.lastrowid
        
        # 2. Thông báo cho Admin
        cursor.execute("SELECT user_id FROM users WHERE role = 'admin'")
        admins = cursor.fetchall()
        admin_msg = f"Có đơn hàng mới {order_number} từ khách hàng {data.user_id}"
        for admin in admins:
            cursor.execute("INSERT INTO notifications (user_id, order_id, message, status) VALUES (%s, %s, %s, 'unread')", 
                           (admin['user_id'], order_id, admin_msg))
        
        db.commit()
        
        # Gửi Socket thời gian thực
        # Cho khách hàng
        try:
            notification_data = {
                "id": customer_notif_id,
                "order_id": order_id,
                "order_number": order_number,
                "message": customer_msg,
                "timestamp": datetime.datetime.now().isoformat()
            }
            await sio.emit("order_status_update", notification_data, room=f"user_{data.user_id}")
            
            # Cho Admin
            admin_notif_data = {
                "order_id": order_id,
                "order_number": order_number,
                "message": admin_msg,
                "timestamp": datetime.datetime.now().isoformat()
            }
            await sio.emit("new_order", admin_notif_data, room="admin")
        except Exception as se:
            print(f"[SOCKET ERROR] Failed to emit checkout notifications: {se}")

        cursor.close()
        db.close()
        return {"success": True, "order_number": order_number, "order_id": order_id}
    except Exception as e:
        return {"error": str(e)}

# ==================== ADMIN & QUẢN LÝ ====================
@app.get("/admin/orders")
def admin_get_all_orders():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT o.*, 
                   o.order_status as status,
                   o.delivery_fee as shipping_fee,
                   u.full_name as customer_name,
                   u.phone as customer_phone,
                   u.email as customer_email,
                   u.address as customer_address
            FROM orders o 
            LEFT JOIN users u ON o.user_id = u.user_id 
            ORDER BY o.created_at DESC
        """)
        orders = cursor.fetchall()
        
        result = []
        for order in orders:
            order_data = convert_types(dict(order))
            # Lấy items của đơn hàng
            cursor.execute("""
                SELECT oi.*, p.product_name, p.image_url 
                FROM order_items oi 
                JOIN products p ON oi.product_id = p.product_id 
                WHERE oi.order_id = %s
            """, (order_data['order_id'],))
            order_data['items'] = [convert_types(dict(i)) for i in cursor.fetchall()]
            result.append(order_data)
        
        cursor.close()
        db.close()
        return result
    except Exception as e:
        return {"error": str(e)}

@app.put("/admin/orders/{order_id}/status")
async def update_order_status(order_id: int, data: dict = Body(...)):
    try:
        new_status = data.get("status")
        if not new_status:
            return {"error": "Thiếu trường status"}
        
        valid_statuses = ['pending', 'confirmed', 'preparing', 'delivering', 'completed', 'cancelled']
        if new_status not in valid_statuses:
            return {"error": f"Trạng thái không hợp lệ. Chỉ chấp nhận: {', '.join(valid_statuses)}"}
        
        db = get_db()
        cursor = db.cursor(dictionary=True)
        
        # Lấy thông tin đơn hàng để biết user_id và mã đơn
        cursor.execute("SELECT user_id, order_number FROM orders WHERE order_id = %s", (order_id,))
        order_info = cursor.fetchone()
        
        if not order_info:
            cursor.close()
            db.close()
            return {"error": "Không tìm thấy đơn hàng"}

        # Nếu hủy đơn thì trả lại kho
        if new_status == 'cancelled':
            cursor.execute("SELECT product_id, quantity FROM order_items WHERE order_id = %s", (order_id,))
            items = cursor.fetchall()
            for item in items:
                cursor.execute("UPDATE products SET stock_quantity = stock_quantity + %s WHERE product_id = %s", (item['quantity'], item['product_id']))

        # SCRUM-66: Lấy trạng thái cũ trước khi cập nhật
        cursor.execute("SELECT order_status FROM orders WHERE order_id = %s", (order_id,))
        old_status_row = cursor.fetchone()
        old_status = old_status_row['order_status'] if old_status_row else None

        cursor.execute("UPDATE orders SET order_status = %s WHERE order_id = %s", (new_status, order_id))

        # SCRUM-66: Ghi log lịch sử trạng thái
        cursor.execute("""
            INSERT INTO order_status_logs (order_id, old_status, new_status, changed_by, note)
            VALUES (%s, %s, %s, 'admin', NULL)
        """, (order_id, old_status, new_status))
        db.commit()
        
        # Gửi thông báo qua Socket.IO
        user_id = order_info['user_id']
        order_number = order_info['order_number']
        
        status_vns = {
            'pending': 'Chờ xử lý',
            'confirmed': 'Đã xác nhận',
            'preparing': 'Đang chuẩn bị',
            'delivering': 'Đang giao hàng',
            'completed': 'Đã hoàn thành',
            'cancelled': 'Đã hủy'
        }
        status_vn = status_vns.get(new_status, new_status)
        
        notification_data = {
            "order_id": order_id,
            "order_number": order_number,
            "status": new_status,
            "message": f"Đơn hàng {order_number} của bạn đã được cập nhật trạng thái: {status_vn}",
            "timestamp": datetime.datetime.now().isoformat()
        }
        
        # Luu thong bao vao database
        cursor.execute("""
            INSERT INTO notifications (user_id, order_id, message, status) 
            VALUES (%s, %s, %s, 'unread')
        """, (user_id, order_id, notification_data["message"]))
        db.commit()
        
        notification_data["id"] = cursor.lastrowid

        print(f"[SOCKET] Emitting notification to user_{user_id}: {notification_data['message']}")
        await sio.emit("order_status_update", notification_data, room=f"user_{user_id}")
        
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        print(f"[ERROR] Update status failed: {e}")
        return {"error": str(e)}

# ==================== SCRUM-62/64: API HỦY ĐƠN HÀNG ====================
class CancelOrderRequest(BaseModel):
    cancel_reason: Optional[str] = None
    cancelled_by: Optional[str] = "customer"  # admin / customer

@app.post("/orders/{order_id}/cancel")
async def cancel_order(order_id: int, data: CancelOrderRequest):
    """SCRUM-62: Huỷ đơn hàng với validation trạng thái"""
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute(
            "SELECT order_id, order_status, order_number, user_id, total_amount, payment_method "
            "FROM orders WHERE order_id = %s", (order_id,)
        )
        order = cursor.fetchone()
        if not order:
            cursor.close(); db.close()
            return {"success": False, "error": "Không tìm thấy đơn hàng"}

        # SCRUM-62: Validation - chỉ huỷ được khi đang ở trạng thái pending hoặc confirmed
        current_status = order['order_status']
        # Hỗ trợ cả trạng thái tiếng Anh và tiếng Việt để tương thích ngược
        cancellable = ['pending', 'confirmed', 'preparing', 'chờ xử lý', 'đã xác nhận', 'đang chuẩn bị', 'đang xử lý']
        
        if not current_status or current_status.lower() not in [s.lower() for s in cancellable]:
            cursor.close(); db.close()
            status_display = current_status or "Không xác định"
            return {"success": False, "error": f"Không thể hủy đơn hàng đang ở trạng thái '{status_display}'. Chỉ có thể hủy khi đơn hàng chờ xác nhận."}

        # SCRUM-63: Trả lại tồn kho
        cursor.execute("SELECT product_id, quantity FROM order_items WHERE order_id = %s", (order_id,))
        items = cursor.fetchall()
        for item in items:
            cursor.execute(
                "UPDATE products SET stock_quantity = stock_quantity + %s WHERE product_id = %s",
                (item['quantity'], item['product_id'])
            )

        # Cập nhật trạng thái đơn hàng
        print(f"[DEBUG] Cancelling order {order_id}. Current status: {current_status}")
        cursor.execute(
            "UPDATE orders SET order_status = 'cancelled', cancel_reason = %s, cancelled_by = %s WHERE order_id = %s",
            (data.cancel_reason or 'Khách hàng yêu cầu hủy', data.cancelled_by, order_id)
        )

        # SCRUM-66: Ghi log lịch sử
        try:
            print(f"[DEBUG] Logging status change for order {order_id}")
            cursor.execute(
                "INSERT INTO order_status_logs (order_id, old_status, new_status, changed_by, note) VALUES (%s, %s, 'cancelled', %s, %s)",
                (order_id, current_status, data.cancelled_by, data.cancel_reason)
            )
        except Exception as log_e:
            print(f"[ERROR] Failed to log status change: {log_e}")
            # Khong dung execution neu chi loi log, nhung bao loi vao console

        order_number = order['order_number']
        user_id = order['user_id']
        print(f"[DEBUG] Order {order_number} cancelled successfully in DB")

        # SCRUM-64: Thông báo hoàn tiền (nếu thanh toán online)
        is_online = order.get('payment_method') in ['qr', 'online']
        if is_online:
            refund_msg = f"Đơn hàng {order_number} đã hủy. Hoàn tiền {int(order.get('total_amount', 0)):,}đ trong 3-5 ngày làm việc."
        else:
            refund_msg = f"Đơn hàng {order_number} đã được hủy thành công."

        cancel_reason_text = data.cancel_reason or 'Không rõ lý do'
        customer_msg = f"{refund_msg} Lý do: {cancel_reason_text}"
        cursor.execute(
            "INSERT INTO notifications (user_id, order_id, message, status) VALUES (%s, %s, %s, 'unread')",
            (user_id, order_id, customer_msg)
        )

        # Thông báo admin
        cursor.execute("SELECT user_id FROM users WHERE role = 'admin'")
        admins = cursor.fetchall()
        admin_msg = f"Đơn {order_number} bị hủy bởi {data.cancelled_by}. Lý do: {cancel_reason_text}"
        for admin in admins:
            cursor.execute(
                "INSERT INTO notifications (user_id, order_id, message, status) VALUES (%s, %s, %s, 'unread')",
                (admin['user_id'], order_id, admin_msg)
            )

        db.commit()

        # Emit socket
        try:
            await sio.emit("order_status_update", {
                "order_id": order_id, "order_number": order_number,
                "status": "cancelled", "message": customer_msg,
                "timestamp": datetime.datetime.now().isoformat()
            }, room=f"user_{user_id}")
            await sio.emit("order_cancelled", {"order_id": order_id, "order_number": order_number, "message": admin_msg}, room="admin")
        except Exception as se:
            print(f"[SOCKET] {se}")

        cursor.close(); db.close()
        return {"success": True, "message": refund_msg}
    except Exception as e:
        print(f"[ERROR] cancel_order: {e}")
        return {"success": False, "error": str(e)}

# GET log lịch sử trạng thái đơn hàng
@app.get("/orders/{order_id}/status-logs")
def get_order_status_logs(order_id: int):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute(
            "SELECT * FROM order_status_logs WHERE order_id = %s ORDER BY created_at ASC",
            (order_id,)
        )
        logs = cursor.fetchall()
        cursor.close(); db.close()
        return [convert_types(dict(l)) for l in logs]
    except Exception as e:
        return {"error": str(e)}

@app.get("/admin/stats/summary")
def get_admin_summary():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        
        cursor.execute("SELECT SUM(total_amount) as today_revenue FROM orders WHERE DATE(created_at) = CURDATE() AND order_status != 'cancelled'")
        today_revenue = cursor.fetchone()["today_revenue"] or 0
        
        cursor.execute("SELECT COUNT(*) as new_orders FROM orders WHERE order_status = 'pending'")
        new_orders = cursor.fetchone()["new_orders"]
        
        cursor.execute("SELECT COUNT(*) as total_products FROM products")
        total_products = cursor.fetchone()["total_products"]
        
        cursor.execute("SELECT COUNT(*) as total_users FROM users WHERE role = 'customer'")
        total_users = cursor.fetchone()["total_users"]
        
        # Tổng doanh thu
        cursor.execute("SELECT SUM(total_amount) as total_revenue FROM orders WHERE order_status = 'completed'")
        total_revenue = cursor.fetchone()["total_revenue"] or 0

        # Đơn đang xử lý
        cursor.execute("SELECT COUNT(*) as processing FROM orders WHERE order_status IN ('confirmed','preparing','delivering')")
        processing = cursor.fetchone()["processing"]

        cursor.execute("SELECT COUNT(*) as pending_reviews FROM reviews WHERE status = 'pending'")
        pending_reviews = cursor.fetchone()["pending_reviews"]
        
        cursor.close()
        db.close()
        return {
            "today_revenue": float(today_revenue),
            "total_revenue": float(total_revenue),
            "new_orders": new_orders,
            "processing_orders": processing,
            "total_products": total_products,
            "total_users": total_users,
            "pending_reviews": pending_reviews
        }
    except Exception as e:
        return {"error": str(e)}

@app.get("/admin/stats/revenue")
def get_revenue_chart():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT DATE(created_at) as date, SUM(total_amount) as revenue 
            FROM orders 
            WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND order_status != 'cancelled'
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        """)
        stats = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(dict(s)) for s in stats]
    except Exception as e:
        return {"error": str(e)}

@app.get("/admin/users")
def get_all_users():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT user_id, username, email, full_name, phone, role, created_at FROM users ORDER BY created_at DESC")
        users = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(dict(u)) for u in users]
    except Exception as e:
        return {"error": str(e)}

# ==================== SOCKET.IO EVENTS ====================

@sio.event
async def connect(sid, environ, auth=None):
    print(f"[SOCKET] User connected: {sid}")
    # Thuong thi frontend se truyen user_id qua auth hoac query params
    if auth and 'user_id' in auth:
        user_id = str(auth['user_id'])
        await sio.enter_room(sid, f"user_{user_id}")
        print(f"[SOCKET] User {user_id} joined room user_{user_id}")

@sio.event
async def disconnect(sid):
    print(f"[SOCKET] User disconnected: {sid}")

@sio.on('register_user')
async def on_register_user(sid, data):
    user_id = str(data.get('user_id'))
    if user_id:
        await sio.enter_room(sid, f"user_{user_id}")
        
        # Kiem tra quyen admin de vao room admin
        try:
            db = get_db()
            cursor = db.cursor(dictionary=True)
            cursor.execute("SELECT role FROM users WHERE user_id = %s", (user_id,))
            user = cursor.fetchone()
            cursor.close()
            db.close()
            
            if user and user['role'] == 'admin':
                await sio.enter_room(sid, 'admin')
                print(f"[SOCKET] Admin {user_id} joined room admin")
        except Exception as e:
            print(f"[SOCKET ERROR] Role check failed: {e}")
            
        print(f"[SOCKET] Manual register: User {user_id} joined room user_{user_id}")

@sio.event
async def ping_test(sid, data):
    print(f"[SOCKET] Ping received from {sid}")
    await sio.emit('pong_test', {"message": "Server is alive!"}, room=sid)

# ==========================================================

@app.put("/admin/users/{user_id}/role")
def update_user_role(user_id: int, data: dict = Body(...)):
    try:
        new_role = data.get("role")
        if new_role not in ['customer', 'admin']:
            return {"error": "Vai trò không hợp lệ"}
        db = get_db()
        cursor = db.cursor()
        cursor.execute("UPDATE users SET role = %s WHERE user_id = %s", (new_role, user_id))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.delete("/admin/users/{user_id}")
def delete_user(user_id: int):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("DELETE FROM users WHERE user_id = %s AND role != 'admin'", (user_id,))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

# API Quản lý sản phẩm (CRUD) cho Admin
@app.post("/products")
def create_product(
    product_name: str = Form(...), category_id: int = Form(...), price: float = Form(...),
    description: str = Form(""), image_url: str = Form(...), stock_quantity: int = Form(100),
    is_featured: int = Form(0)
):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("""
            INSERT INTO products (product_name, category_id, price, description, image_url, stock_quantity, is_featured, is_available)
            VALUES (%s, %s, %s, %s, %s, %s, %s, 1)
        """, (product_name, category_id, price, description, image_url, stock_quantity, is_featured))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.put("/products/{product_id}")
def update_product(
    product_id: int, product_name: str = Form(...), category_id: int = Form(...), 
    price: float = Form(...), description: str = Form(""), image_url: str = Form(...), 
    stock_quantity: int = Form(100), is_featured: int = Form(0)
):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("""
            UPDATE products SET product_name=%s, category_id=%s, price=%s, description=%s, 
            image_url=%s, stock_quantity=%s, is_featured=%s WHERE product_id=%s
        """, (product_name, category_id, price, description, image_url, stock_quantity, is_featured, product_id))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.delete("/products/{product_id}")
def delete_product(product_id: int):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("DELETE FROM products WHERE product_id = %s", (product_id,))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.get("/admin/promotions")
def admin_get_promotions():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT * FROM promotions ORDER BY created_at DESC")
        promos = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(dict(p)) for p in promos]
    except Exception as e:
        return {"error": str(e)}

@app.post("/vouchers/create")
def admin_create_voucher(data: VoucherCreateSchema):
    try:
        db = get_db()
        cursor = db.cursor()
        print(f"[ADMIN] Tao voucher moi: {data.promo_code}")
        cursor.execute("""
            INSERT INTO promotions (promo_code, discount_type, discount_value, min_order_amount, description, target_type, target_ids, is_active)
            VALUES (%s, %s, %s, %s, %s, %s, %s, 1)
        """, (data.promo_code, data.discount_type, data.discount_value, 
              data.min_order_amount, data.description, 
              data.target_type, data.target_ids))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        print(f"[-] Loi khi tao voucher: {e}")
        return {"error": str(e)}

@app.put("/promotions/{promo_id}/toggle")
def toggle_promotion(promo_id: int, data: dict = Body(...)):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("UPDATE promotions SET is_active = %s WHERE promo_id = %s", (data.get('is_active', 1), promo_id))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.delete("/promotions/{promo_id}")
def admin_delete_promotion(promo_id: int):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("DELETE FROM promotions WHERE promo_id = %s", (promo_id,))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.get("/admin/reviews")
def admin_get_reviews():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT r.*, u.full_name as user_name, u.avatar_url, p.product_name 
            FROM reviews r 
            JOIN users u ON r.user_id = u.user_id 
            JOIN products p ON r.product_id = p.product_id 
            ORDER BY r.created_at DESC
        """)
        reviews = cursor.fetchall()
        
        result = []
        for r in reviews:
            rev_data = convert_types(dict(r))
            cursor.execute("SELECT reply_text FROM review_replies WHERE review_id = %s LIMIT 1", (rev_data['review_id'],))
            reply = cursor.fetchone()
            rev_data['admin_reply'] = reply['reply_text'] if reply else None
            result.append(rev_data)
            
        cursor.close()
        db.close()
        return result
    except Exception as e:
        return {"error": str(e)}

@app.put("/admin/reviews/{review_id}/status")
def update_review_status(review_id: int, data: dict = Body(...)):
    try:
        new_status = data.get('status')
        if new_status not in ['pending', 'approved', 'rejected']:
            return {"error": "Trạng thái không hợp lệ"}
        db = get_db()
        cursor = db.cursor()
        cursor.execute("UPDATE reviews SET status = %s WHERE review_id = %s", (new_status, review_id))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.put("/admin/reviews/{review_id}/reply")
def reply_to_review(review_id: int, data: dict = Body(...)):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("SELECT user_id FROM users WHERE role = 'admin' LIMIT 1")
        admin = cursor.fetchone()
        admin_id = admin[0] if admin else 1
        
        cursor.execute("DELETE FROM review_replies WHERE review_id = %s", (review_id,))
        cursor.execute("INSERT INTO review_replies (review_id, user_id, reply_text) VALUES (%s, %s, %s)", (review_id, admin_id, data['reply']))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.delete("/admin/reviews/{review_id}")
def admin_delete_review(review_id: int):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("DELETE FROM review_replies WHERE review_id = %s", (review_id,))
        cursor.execute("DELETE FROM reviews WHERE review_id = %s", (review_id,))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.get("/orders/user/{user_id}/details")
def get_user_orders_detail(user_id: int):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT *, 
                   order_status as status,
                   delivery_fee as shipping_fee
            FROM orders 
            WHERE user_id = %s 
            ORDER BY created_at DESC
        """, (user_id,))
        orders = cursor.fetchall()
        
        result = []
        for order in orders:
            order_data = convert_types(dict(order))
            cursor.execute("SELECT oi.*, p.product_name, p.image_url FROM order_items oi JOIN products p ON oi.product_id = p.product_id WHERE oi.order_id = %s", (order_data['order_id'],))
            order_data['items'] = [convert_types(dict(i)) for i in cursor.fetchall()]
            result.append(order_data)
            
        cursor.close()
        db.close()
        return result
    except Exception as e:
        return {"error": str(e)}

# ==================== XÁC THỰC GOOGLE ====================
class GoogleAuthRequest(BaseModel):
    token: str
    profile: Optional[dict] = None

@app.post("/auth/google")
async def google_auth(data: GoogleAuthRequest):
    """
    Nhận id_token từ Google GSI SDK hoặc access_token.
    """
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            if data.token.startswith("ya29."):
                res = await client.get(
                    "https://www.googleapis.com/oauth2/v3/userinfo",
                    headers={"Authorization": f"Bearer {data.token}"}
                )
            else:
                res = await client.get(
                    "https://oauth2.googleapis.com/tokeninfo",
                    params={"id_token": data.token}
                )
        
        if res.status_code != 200:
            return {"error": "Token Google không hợp lệ"}
        
        profile = res.json()
        
        if "error_description" in profile:
            return {"error": profile["error_description"]}
        
        google_id = profile.get("sub")
        email = profile.get("email")
        full_name = profile.get("name", email.split("@")[0] if email else "Google User")
        avatar_url = profile.get("picture")
        
        if not google_id or not email:
            return {"error": "Không lấy được thông tin Google"}
        
        db = get_db()
        cursor = db.cursor(dictionary=True)
        
        # Kiểm tra theo google_id hoặc email
        cursor.execute("SELECT * FROM users WHERE google_id = %s OR email = %s", (google_id, email))
        user = cursor.fetchone()
        
        if not user:
            # Tạo tài khoản mới
            username = f"g_{email.split('@')[0]}_{random.randint(100, 999)}"
            cursor.execute(
                "INSERT INTO users (username, password, email, full_name, role, google_id, avatar_url) VALUES (%s, 'google_auth', %s, %s, 'customer', %s, %s)",
                (username, email, full_name, google_id, avatar_url)
            )
            db.commit()
            new_id = cursor.lastrowid
            user = {
                "user_id": new_id, "username": username, "email": email, 
                "full_name": full_name, "role": "customer", 
                "avatar_url": avatar_url, "google_id": google_id
            }
        else:
            # Cập nhật google_id nếu chưa có (đăng nhập bằng email thường trước)
            if not user.get("google_id"):
                cursor.execute("UPDATE users SET google_id = %s, avatar_url = COALESCE(avatar_url, %s) WHERE user_id = %s", 
                               (google_id, avatar_url, user["user_id"]))
                db.commit()
            user = dict(user)
        
        cursor.close()
        db.close()
        
        return {
            "success": True, 
            "user": {
                "id": user["user_id"],
                "username": user["username"],
                "email": user["email"],
                "full_name": user.get("full_name") or full_name,
                "role": user.get("role", "customer"),
                "avatar": user.get("avatar_url") or avatar_url or f"https://ui-avatars.com/api/?name={full_name}&background=ef4444&color=fff"
            }
        }
    except httpx.TimeoutException:
        return {"error": "Google server timeout. Vui lòng thử lại."}
    except Exception as e:
        return {"error": str(e)}

@app.get("/user/{user_id}/profile")
def get_user_profile(user_id: int):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT user_id, username, email, full_name, phone, address, role, avatar_url FROM users WHERE user_id = %s", (user_id,))
        user = cursor.fetchone()
        cursor.close()
        db.close()
        return {"success": True, "user": convert_types(dict(user))} if user else {"error": "Không tìm thấy user"}
    except Exception as e:
        return {"error": str(e)}

@app.put("/user/{user_id}/profile")
def update_user_profile(user_id: int, full_name: str = Form(None), phone: str = Form(None), address: str = Form(None)):
    try:
        db = get_db()
        cursor = db.cursor()
        updates = []
        values = []
        if full_name:
            updates.append("full_name = %s")
            values.append(full_name)
        if phone:
            updates.append("phone = %s")
            values.append(phone)
        if address:
            updates.append("address = %s")
            values.append(address)
        
        if updates:
            values.append(user_id)
            cursor.execute(f"UPDATE users SET {', '.join(updates)} WHERE user_id = %s", values)
            db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.put("/user/{user_id}/password")
def change_password(user_id: int, old_password: str = Form(...), new_password: str = Form(...)):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT password FROM users WHERE user_id = %s", (user_id,))
        user = cursor.fetchone()
        
        if not user or not verify_password(old_password, user["password"]):
            cursor.close()
            db.close()
            return {"error": "Mật khẩu cũ không chính xác"}
            
        cursor.execute("UPDATE users SET password = %s WHERE user_id = %s", (hash_password(new_password), user_id))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.post("/user/{user_id}/avatar")
async def upload_avatar(user_id: int, file: UploadFile = File(...)):
    try:
        # Tao thu muc uploads neu chua co
        upload_dir = os.path.join(os.getcwd(), "uploads", "avatars")
        if not os.path.exists(upload_dir):
            os.makedirs(upload_dir, exist_ok=True)
            
        # Tao ten file duy nhat
        ext = os.path.splitext(file.filename)[1]
        filename = f"avatar_{user_id}_{int(datetime.datetime.now().timestamp())}{ext}"
        filepath = os.path.join(upload_dir, filename)
        
        with open(filepath, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
            
        avatar_url = f"/uploads/avatars/{filename}"
        
        db = get_db()
        cursor = db.cursor()
        cursor.execute("UPDATE users SET avatar_url = %s WHERE user_id = %s", (avatar_url, user_id))
        db.commit()
        cursor.close()
        db.close()
        
        return {"success": True, "avatar_url": avatar_url}
    except Exception as e:
        return {"error": str(e)}

# ==================== HỆ THỐNG THÔNG BÁO (NOTIFICATIONS) ====================
@app.get("/notifications/{user_id}")
def get_user_notifications(user_id: int):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("""
            SELECT * FROM notifications 
            WHERE user_id = %s 
            ORDER BY created_at DESC 
            LIMIT 50
        """, (user_id,))
        notifications = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(dict(n)) for n in notifications]
    except Exception as e:
        return {"error": str(e)}

@app.put("/notifications/{notification_id}/read")
def mark_notification_read(notification_id: int):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("UPDATE notifications SET status = 'read' WHERE id = %s", (notification_id,))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.put("/notifications/user/{user_id}/read-all")
def mark_all_notifications_read(user_id: int):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("UPDATE notifications SET status = 'read' WHERE user_id = %s", (user_id,))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.get("/user/{user_id}/addresses")
def get_user_addresses(user_id: int):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT * FROM user_addresses WHERE user_id = %s ORDER BY is_default DESC, created_at DESC", (user_id,))
        addresses = cursor.fetchall()
        cursor.close()
        db.close()
        return [convert_types(dict(a)) for a in addresses]
    except Exception as e:
        return {"error": str(e)}

@app.post("/user/{user_id}/addresses")
def add_user_address(
    user_id: int, recipient_name: str = Form(...), phone_number: str = Form(...),
    street_address: str = Form(...), city: str = Form(...), is_default: int = Form(0)
):
    try:
        db = get_db()
        cursor = db.cursor()
        
        if is_default:
            cursor.execute("UPDATE user_addresses SET is_default = 0 WHERE user_id = %s", (user_id,))
            
        cursor.execute("""
            INSERT INTO user_addresses (user_id, recipient_name, phone_number, street_address, city, is_default)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (user_id, recipient_name, phone_number, street_address, city, is_default))
        
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.put("/user/addresses/{address_id}")
def update_user_address(
    address_id: int, recipient_name: str = Form(None), phone_number: str = Form(None),
    street_address: str = Form(None), city: str = Form(None), is_default: int = Form(None)
):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        
        # Lay user_id cua dia chi nay
        cursor.execute("SELECT user_id FROM user_addresses WHERE address_id = %s", (address_id,))
        record = cursor.fetchone()
        if not record:
            cursor.close()
            db.close()
            return {"error": "Không tìm thấy địa chỉ"}
        
        user_id = record["user_id"]
        
        updates = []
        values = []
        if recipient_name is not None:
            updates.append("recipient_name = %s")
            values.append(recipient_name)
        if phone_number is not None:
            updates.append("phone_number = %s")
            values.append(phone_number)
        if street_address is not None:
            updates.append("street_address = %s")
            values.append(street_address)
        if city is not None:
            updates.append("city = %s")
            values.append(city)
        if is_default is not None:
            updates.append("is_default = %s")
            values.append(is_default)
            if int(is_default) == 1:
                # Reset tat ca cac dia chi khac cua user nay
                cursor.execute("UPDATE user_addresses SET is_default = 0 WHERE user_id = %s", (user_id,))
        
        if updates:
            values.append(address_id)
            cursor.execute(f"UPDATE user_addresses SET {', '.join(updates)} WHERE address_id = %s", values)
            db.commit()
            
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

@app.delete("/user/addresses/{address_id}")
def delete_user_address(address_id: int):
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute("DELETE FROM user_addresses WHERE address_id = %s", (address_id,))
        db.commit()
        cursor.close()
        db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}

# ==================== UPLOAD MINH CHỨNG THANH TOÁN (SCRUM-33,35,36,37,38,39,40,41,42,43,44,45,46) ====================
@app.post("/orders/{order_id}/payment-proof")
async def upload_payment_proof(
    order_id: int,
    user_id: int = Form(...),
    file: UploadFile = File(...)
):
    """Upload ảnh minh chứng chuyển khoản - SCRUM-37"""
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        # SCRUM-42: Kiểm tra quyền sở hữu đơn hàng
        cursor.execute("SELECT user_id, order_number FROM orders WHERE order_id = %s", (order_id,))
        order = cursor.fetchone()
        if not order:
            cursor.close(); db.close()
            return {"error": "Không tìm thấy đơn hàng"}
        if int(order['user_id']) != int(user_id):
            cursor.close(); db.close()
            return {"error": "Bạn không có quyền upload minh chứng cho đơn hàng này"}

        # SCRUM-33: Validate định dạng file (chỉ .jpg, .jpeg, .png)
        ext = os.path.splitext(file.filename or '')[1].lower()
        allowed_exts = ['.jpg', '.jpeg', '.png']
        if ext not in allowed_exts:
            cursor.close(); db.close()
            return {"error": "Chỉ chấp nhận file .jpg, .jpeg hoặc .png"}

        # SCRUM-33: Kiểm tra kích thước < 5MB
        content = await file.read()
        if len(content) > 5 * 1024 * 1024:
            cursor.close(); db.close()
            return {"error": "Kích thước file không được vượt quá 5MB"}

        # SCRUM-38: Lưu file vào server
        upload_dir = os.path.join(os.getcwd(), "uploads", "payment_proofs")
        os.makedirs(upload_dir, exist_ok=True)
        timestamp = int(datetime.datetime.now().timestamp())
        filename = f"proof_{order_id}_{user_id}_{timestamp}{ext}"
        filepath = os.path.join(upload_dir, filename)
        with open(filepath, "wb") as buf:
            buf.write(content)

        # SCRUM-39: Lưu URL vào payment_proof_url
        # SCRUM-44: payment_status = 1 (Chờ xác nhận)
        proof_url = f"/uploads/payment_proofs/{filename}"
        cursor.execute(
            "UPDATE orders SET payment_proof_url = %s, payment_status = 1 WHERE order_id = %s",
            (proof_url, order_id)
        )

        order_number = order['order_number']

        # SCRUM-41: Thông báo cho Admin
        cursor.execute("SELECT user_id FROM users WHERE role = 'admin'")
        admins = cursor.fetchall()
        admin_msg = f"[Minh ch\u1ee9ng] \u0110\u01a1n h\u00e0ng {order_number} \u0111\u00e3 c\u00f3 \u1ea3nh x\u00e1c nh\u1eadn chuy\u1ec3n kho\u1ea3n"
        for admin in admins:
            cursor.execute(
                "INSERT INTO notifications (user_id, order_id, message, status) VALUES (%s, %s, %s, 'unread')",
                (admin['user_id'], order_id, admin_msg)
            )

        # Thông báo cho khách hàng - SCRUM-36
        customer_msg = f"Minh ch\u1ee9ng c\u1ee7a \u0111\u01a1n h\u00e0ng {order_number} \u0111\u00e3 g\u1eedi th\u00e0nh c\u00f4ng v\u00e0 \u0111ang ch\u1edd x\u00e1c nh\u1eadn."
        cursor.execute(
            "INSERT INTO notifications (user_id, order_id, message, status) VALUES (%s, %s, %s, 'unread')",
            (user_id, order_id, customer_msg)
        )
        db.commit()

        # SCRUM-41: Emit socket cho admin
        try:
            await sio.emit("new_payment_proof", {
                "order_id": order_id, "order_number": order_number,
                "message": admin_msg, "proof_url": proof_url,
                "timestamp": datetime.datetime.now().isoformat()
            }, room="admin")
        except Exception as se:
            print(f"[SOCKET ERROR] {se}")

        cursor.close(); db.close()
        return {"success": True, "proof_url": proof_url, "message": customer_msg}
    except Exception as e:
        print(f"[ERROR] upload_payment_proof: {e}")
        return {"error": str(e)}


@app.put("/admin/orders/{order_id}/payment-status")
def admin_update_payment_status(order_id: int, data: dict = Body(...)):
    """Admin xác minh minh chứng thanh toán"""
    try:
        payment_status = data.get("payment_status")
        if payment_status not in [0, 1, 2, 3]:
            return {"error": "payment_status không hợp lệ (0-3)"}
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT user_id, order_number FROM orders WHERE order_id = %s", (order_id,))
        order = cursor.fetchone()
        if not order:
            cursor.close(); db.close()
            return {"error": "Không tìm thấy đơn hàng"}

        if payment_status == 2:  # Đã thanh toán → confirmed
            cursor.execute(
                "UPDATE orders SET payment_status = %s, order_status = 'confirmed' WHERE order_id = %s",
                (payment_status, order_id)
            )
        else:
            cursor.execute(
                "UPDATE orders SET payment_status = %s WHERE order_id = %s",
                (payment_status, order_id)
            )

        status_msgs = {
            2: f"Thanh to\u00e1n \u0111\u01a1n h\u00e0ng {order['order_number']} \u0111\u00e3 \u0111\u01b0\u1ee3c x\u00e1c nh\u1eadn!",
            3: f"Minh ch\u1ee9ng \u0111\u01a1n h\u00e0ng {order['order_number']} kh\u00f4ng h\u1ee3p l\u1ec7. Vui l\u00f2ng g\u1eedi l\u1ea1i."
        }
        if payment_status in status_msgs:
            cursor.execute(
                "INSERT INTO notifications (user_id, order_id, message, status) VALUES (%s, %s, %s, 'unread')",
                (order['user_id'], order_id, status_msgs[payment_status])
            )
        db.commit()
        cursor.close(); db.close()
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}


# ==================== SCRUM-72: OTP RESET PASSWORD ====================
class OTPRequestSchema(BaseModel):
    email: str

class OTPVerifySchema(BaseModel):
    email: str
    otp: str
    new_password: str

@app.post("/auth/forgot-password")
def forgot_password(data: OTPRequestSchema):
    """Gửi OTP reset password qua email"""
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT user_id, full_name FROM users WHERE email = %s", (data.email,))
        user = cursor.fetchone()
        cursor.close(); db.close()

        if not user:
            # Trả về success để tránh leak thông tin email tồn tại
            return {"success": True, "message": "Nếu email tồn tại, mã OTP sẽ được gửi."}

        # Tạo OTP 6 chữ số
        otp = ''.join(random.choices(string.digits, k=6))
        expires_at = datetime.datetime.now() + datetime.timedelta(minutes=10)
        _otp_store[data.email] = {"otp": otp, "expires_at": expires_at, "user_id": user["user_id"]}

        # Log OTP ra console (mock email - production dùng SMTP)
        print(f"\n{'='*50}")
        print("[OTP RESET PASSWORD - MOCK EMAIL]")
        print(f"To: {data.email}")
        print(f"OTP: {otp}  (hết hạn sau 10 phút)")
        print(f"{'='*50}\n")

        # TODO: Gửi email thực với smtplib nếu cấu hình SMTP
        # import smtplib; smtplib.SMTP('smtp.gmail.com', 587)...

        return {"success": True, "message": "Mã OTP đã được gửi (xem console backend).", "dev_otp": otp}
    except Exception as e:
        return {"error": str(e)}

@app.post("/auth/reset-password")
def reset_password(data: OTPVerifySchema):
    """Xác minh OTP và đặt lại mật khẩu"""
    try:
        if data.email not in _otp_store:
            return {"error": "OTP không hợp lệ hoặc đã hết hạn"}

        stored = _otp_store[data.email]
        if datetime.datetime.now() > stored["expires_at"]:
            del _otp_store[data.email]
            return {"error": "OTP đã hết hạn. Vui lòng yêu cầu mã mới."}

        if stored["otp"] != data.otp:
            return {"error": "Mã OTP không chính xác"}

        if len(data.new_password) < 6:
            return {"error": "Mật khẩu mới phải có ít nhất 6 ký tự"}

        # Cập nhật mật khẩu mới (có hash)
        hashed_pw = hash_password(data.new_password)
        db = get_db()
        cursor = db.cursor()
        cursor.execute("UPDATE users SET password = %s WHERE user_id = %s", (hashed_pw, stored["user_id"]))
        db.commit()
        cursor.close(); db.close()

        # Xóa OTP đã dùng
        del _otp_store[data.email]

        return {"success": True, "message": "Mật khẩu đã được cập nhật thành công!"}
    except Exception as e:
        return {"error": str(e)}

# Đảm bảo mount thư mục uploads để truy cập ảnh
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Khởi tạo Socket.IO ASGIApp sau khi tất cả routes đã được thêm vào app
sio_app = socketio.ASGIApp(sio, app)

# ==================== KHỞI CHẠY SERVER ====================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:sio_app", host="0.0.0.0", port=8000, reload=True)
