import mysql.connector

# Tự động tạo database nếu chưa có
def ensure_db():
    conn = mysql.connector.connect(host='127.0.0.1', user='root', password='', port=3306)
    curr = conn.cursor()
    curr.execute("CREATE DATABASE IF NOT EXISTS database_shop")
    curr.close()
    conn.close()

ensure_db()
db = mysql.connector.connect(host='127.0.0.1', user='root', password='', database='database_shop', port=3306)
cursor = db.cursor()

# ==================== XÓA DỮ LIỆU CŨ ====================
cursor.execute("SET FOREIGN_KEY_CHECKS = 0")
cursor.execute("DELETE FROM products")
cursor.execute("DELETE FROM categories")
cursor.execute("ALTER TABLE categories AUTO_INCREMENT = 1")
cursor.execute("ALTER TABLE products AUTO_INCREMENT = 1")
cursor.execute("SET FOREIGN_KEY_CHECKS = 1")

# ==================== THÊM DANH MỤC MỚI ====================
categories = [
    (1, 'Burger', 'Các loại burger thơm ngon'),
    (2, 'Gà Rán', 'Gà rán giòn rụm'),
    (3, 'Pizza', 'Pizza nóng hổi'),
    (4, 'Khoai Tây', 'Khoai tây chiên & khoai tây nghiền'),
    (5, 'Đồ Uống', 'Nước ngọt, trà, cà phê'),
    (6, 'Tráng Miệng', 'Kem, bánh ngọt'),
    (7, 'Combo', 'Combo tiết kiệm'),
    (8, 'Mì & Cơm', 'Mì Ý, cơm gà'),
    (9, 'Salad', 'Salad tươi mát'),
]

for cat in categories:
    cursor.execute("INSERT INTO categories (category_id, category_name, description) VALUES (%s, %s, %s)", cat)

# ==================== THÊM SẢN PHẨM MỚI ====================
products = [
    # === BURGER (cat 1) ===
    (1, 'Classic Beef Burger', 'Burger bò Úc 100% kèm rau xà lách, cà chua, hành tây và sốt đặc biệt', 79000, None, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500', 100, 1, 450, 12),
    (1, 'Double Cheeseburger', 'Hai lớp thịt bò kết hợp phô mai Cheddar tan chảy, sốt BBQ đậm đà', 99000, 85000, 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=500', 100, 1, 620, 15),
    (1, 'Chicken Burger', 'Gà rán giòn xếp lớp với bắp cải tím, dưa leo muối và sốt mayo Nhật', 69000, None, 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=500', 100, 0, 380, 10),
    (1, 'Bacon BBQ Burger', 'Thịt bò nướng BBQ, bacon xông khói, phô mai, hành phi giòn', 109000, None, 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=500', 100, 1, 710, 15),
    (1, 'Veggie Burger', 'Burger rau củ nướng, phô mai mozzarella, sốt pesto xanh tươi mát', 65000, None, 'https://images.unsplash.com/photo-1520072959219-c595e76c6a9b?w=500', 100, 0, 290, 12),

    # === GÀ RÁN (cat 2) ===
    (2, 'Gà Rán Truyền Thống (2 miếng)', 'Gà tẩm bột giòn rụm, ướp gia vị bí truyền 12 loại thảo mộc', 59000, None, 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=500', 100, 1, 480, 8),
    (2, 'Gà Rán Cay (3 miếng)', 'Gà rán tẩm ớt Hàn Quốc, giòn ngoài mềm trong, cay xé lưỡi', 89000, 75000, 'https://images.unsplash.com/photo-1562967914-608f82629710?w=500', 100, 1, 580, 10),
    (2, 'Gà Sốt Mật Ong', 'Cánh gà chiên giòn phủ sốt mật ong chanh dây thơm lừng', 79000, None, 'https://images.unsplash.com/photo-1527477396000-e27163b31dee?w=500', 100, 0, 520, 12),
    (2, 'Chicken Nuggets (9 viên)', 'Viên gà nugget chiên vàng giòn, kèm sốt chấm tùy chọn', 55000, None, 'https://images.unsplash.com/photo-1562967914-608f82629710?w=500', 100, 0, 380, 7),
    (2, 'Gà Popcorn', 'Miếng gà nhỏ tẩm bột giòn tan, thơm phức hương tiêu đen', 49000, None, 'https://images.unsplash.com/photo-1585325701165-351af914e4a3?w=500', 100, 0, 350, 8),

    # === PIZZA (cat 3) ===
    (3, 'Pizza Pepperoni', 'Pizza đế mỏng giòn với pepperoni Ý, phô mai mozzarella kéo sợi', 129000, 109000, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500', 100, 1, 850, 20),
    (3, 'Pizza Hải Sản', 'Tôm, mực, nghêu trên nền sốt cà chua và phô mai béo ngậy', 149000, None, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500', 100, 1, 780, 22),
    (3, 'Pizza Margherita', 'Pizza truyền thống Ý với cà chua tươi, mozzarella và lá basil', 99000, None, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500', 100, 0, 650, 18),
    (3, 'Pizza BBQ Gà', 'Gà nướng BBQ, ớt chuông, ngô ngọt trên nền sốt BBQ hun khói', 139000, None, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500', 100, 0, 820, 20),

    # === KHOAI TÂY (cat 4) ===
    (4, 'Khoai Tây Chiên Classic', 'Khoai tây chiên giòn vàng rụm, rắc muối biển tự nhiên', 29000, None, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500', 100, 0, 320, 5),
    (4, 'Khoai Tây Phô Mai', 'Khoai tây chiên phủ sốt phô mai Cheddar nóng chảy, rắc bacon', 45000, None, 'https://images.unsplash.com/photo-1585109649139-366815a0d713?w=500', 100, 1, 480, 8),
    (4, 'Khoai Tây Xoắn', 'Khoai tây xoắn ốc tẩm gia vị cajun cay nhẹ', 35000, None, 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=500', 100, 0, 350, 6),
    (4, 'Onion Rings', 'Hành tây tẩm bột chiên giòn vòng tròn hoàn hảo', 39000, None, 'https://images.unsplash.com/photo-1639024471283-03af67c5870e?w=500', 100, 0, 410, 7),

    # === ĐỒ UỐNG (cat 5) ===
    (5, 'Coca-Cola', 'Nước ngọt Coca-Cola lon 330ml mát lạnh', 18000, None, 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=500', 100, 0, 140, 1),
    (5, 'Trà Đào Cam Sả', 'Trà đào thơm ngát kết hợp cam tươi và sả, đá viên mát lạnh', 35000, None, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500', 100, 1, 120, 5),
    (5, 'Matcha Latte', 'Trà xanh Nhật Bản pha sữa tươi béo ngậy, phục vụ nóng hoặc đá', 45000, None, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=500', 100, 0, 180, 5),
    (5, 'Smoothie Dâu', 'Sinh tố dâu tây tươi xay với sữa chua và mật ong', 49000, None, 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500', 100, 0, 220, 5),
    (5, 'Cà Phê Sữa Đá', 'Cà phê phin truyền thống Việt Nam pha sữa đặc, đá viên tràn ly', 29000, None, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefda?w=500', 100, 1, 90, 3),

    # === TRÁNG MIỆNG (cat 6) ===
    (6, 'Sundae Chocolate', 'Kem vani mịn màng phủ sốt chocolate Bỉ và đậu phộng rang', 39000, None, 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500', 100, 1, 350, 3),
    (6, 'Bánh Tiramisu', 'Bánh Tiramisu Ý truyền thống với lớp kem mascarpone béo ngậy', 55000, None, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=500', 100, 0, 420, 2),
    (6, 'Waffles Trái Cây', 'Bánh waffle giòn nóng hổi phủ trái cây tươi, kem whip và sốt maple', 59000, None, 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?w=500', 100, 0, 480, 8),

    # === COMBO (cat 7) ===
    (7, 'Combo Burger Bò', 'Beef Burger + Khoai tây chiên (M) + Coca-Cola', 115000, 99000, 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=500', 100, 1, 890, 15),
    (7, 'Combo Gà Rán', 'Gà rán 2 miếng + Khoai tây chiên (M) + Pepsi', 99000, 85000, 'https://images.unsplash.com/photo-1513185158878-8d8c2a2a3da3?w=500', 100, 1, 920, 12),
    (7, 'Combo Gia Đình', '2 Burger + 4 Gà rán + 2 Khoai tây (L) + 4 Coca', 350000, 299000, 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?w=500', 100, 1, 2800, 25),

    # === MÌ & CƠM (cat 8) ===
    (8, 'Mì Ý Bò Bằm', 'Spaghetti sốt cà chua thịt bò bằm kiểu Bolognese đậm đà', 75000, None, 'https://images.unsplash.com/photo-1551892374-ecf8754cf8b0?w=500', 100, 0, 580, 18),
    (8, 'Cơm Gà Teriyaki', 'Cơm trắng dẻo kèm gà nướng sốt Teriyaki Nhật Bản, rau củ hấp', 69000, None, 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=500', 100, 1, 520, 15),
    (8, 'Mì Ý Carbonara', 'Spaghetti sốt kem trứng phô mai Parmesan, bacon xông khói', 85000, None, 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=500', 100, 0, 650, 18),
    (8, 'Cơm Tấm Sườn Bì Chả', 'Cơm tấm Sài Gòn truyền thống thơm lức, sườn nướng than hoa mềm mọng', 65000, None, 'https://images.unsplash.com/photo-1633504581786-316c8002b1b9?w=500', 100, 1, 650, 10),

    # === SALAD (cat 9) ===
    (9, 'Caesar Salad', 'Rau romaine tươi giòn, crouton nướng, phô mai Parmesan, sốt Caesar', 55000, None, 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=500', 100, 0, 180, 5),
    (9, 'Salad Gà Nướng', 'Mix rau organic, gà nướng cắt lát, cherry tomato, sốt mè rang', 65000, None, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500', 100, 1, 250, 8),
    (9, 'Salad Bò Úc', 'Thịt bò Úc áp chảo mềm ngọt mọng nước cùng xà lách tươi xanh', 85000, None, 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=500', 100, 0, 320, 8),

    # === ĐỒ UỐNG MỚI (cat 5) ===
    (5, 'Trà Sữa Trân Châu Đường Đen', 'Trà sữa đậm vị Đài Loan cùng trân châu dai giòn thơm mùi đường đen', 45000, 35000, 'https://images.unsplash.com/photo-1561726715-dd0b1d3d6a9b?w=500', 100, 1, 350, 3),
    (5, 'Sinh Tố Bơ', 'Bơ sáp loại 1 béo ngậy xay cùng sữa đặc và sữa tươi', 55000, None, 'https://images.unsplash.com/photo-1605807646983-377bc5a76493?w=500', 100, 0, 400, 5),

    # === TRÁNG MIỆNG MỚI (cat 6) ===
    (6, 'Panna Cotta Dâu Rừng', 'Tráng miệng kiểu Ý núng nính, mềm mịn béo ngậy kèm mứt dâu', 55000, None, 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=500', 100, 1, 250, 2),
]

for p in products:
    cursor.execute("""
        INSERT INTO products (category_id, product_name, description, price, discount_price, image_url, stock_quantity, is_featured, calories, preparation_time) 
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """, p)

db.commit()

# Verify
cursor.execute("SELECT COUNT(*) FROM products")
total = cursor.fetchone()
print(f"Da them thanh cong {total[0]} san pham!")

cursor.execute("SELECT COUNT(*) FROM categories")
total = cursor.fetchone()
print(f"Da them thanh cong {total[0]} danh muc!")

db.close()
