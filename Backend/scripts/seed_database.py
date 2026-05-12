import mysql.connector
import datetime

# Kết nối database
db = mysql.connector.connect(
    host="127.0.0.1",
    user="root",
    password="",
    database="database_shop",
    port=3306
)
cursor = db.cursor()

def seed_data():
    try:
        print("--- Bắt đầu nạp dữ liệu chuẩn ---")
        
        # 0. Tắt kiểm tra khóa ngoại để xóa sạch dữ liệu cũ
        cursor.execute("SET FOREIGN_KEY_CHECKS = 0")
        tables = ['review_replies', 'reviews', 'promotions', 'order_items', 'orders', 'cart_items', 'products', 'categories']
        for table in tables:
            cursor.execute(f"DELETE FROM {table}")
            cursor.execute(f"ALTER TABLE {table} AUTO_INCREMENT = 1")
        cursor.execute("SET FOREIGN_KEY_CHECKS = 1")

        # 1. Nạp DANH MỤC (9 danh mục như lịch sử)
        categories = [
            (1, 'Burgers', 'Các loại burger bò, gà, rau củ thơm ngon'),
            (2, 'Gà Rán', 'Gà rán truyền thống, cánh gà sốt cay, nuggets'),
            (3, 'Pizza', 'Pizza Ý đế mỏng giòn với nhiều loại topping'),
            (4, 'Khoai Tây', 'Khoai tây chiên, khoai tây múi cau, khoai tây phô mai'),
            (5, 'Đồ Uống', 'Coca, trà đào cam sả, matcha latte, cà phê'),
            (6, 'Tráng Miệng', 'Kem Sundae, bánh Tiramisu, Waffles trái cây'),
            (7, 'Combo', 'Các gói combo tiết kiệm cho cá nhân và gia đình'),
            (8, 'Mì & Cơm', 'Mì Ý bò bằm, cơm gà Teriyaki'),
            (9, 'Salad', 'Salad tươi sạch với các loại sốt đặc biệt'),
        ]
        cursor.executemany("INSERT INTO categories (category_id, category_name, description) VALUES (%s, %s, %s)", categories)
        print(f"Đã nạp {len(categories)} danh mục.")

        # 2. Nạp SẢN PHẨM (Mẫu phong phú)
        products = [
            # Burgers
            (1, 'Classic Beef Burger', 'Bò Úc nướng, phô mai, rau tươi, sốt đặc biệt', 79000, 69000, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500', 100, 1, 450, 12),
            (1, 'Chicken Crispy Burger', 'Gà rán giòn, sốt mayo, xà lách tươi', 65000, None, 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?w=500', 100, 0, 420, 10),
            (1, 'Double Cheese Burger', '2 lớp thịt bò, 2 lớp phô mai tan chảy', 95000, 85000, 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=500', 100, 1, 650, 15),
            
            # Gà Rán
            (2, 'Gà Rán Cay (2 miếng)', 'Gà tẩm bột chiên giòn với vị cay nồng Hàn Quốc', 59000, None, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=500', 100, 1, 520, 8),
            (2, 'Khoai Gà Nuggets (9 viên)', 'Gà viên không xương chiên vàng', 45000, 39000, 'https://images.unsplash.com/photo-1562967914-608f82629710?w=500', 50, 0, 310, 5),
            
            # Pizza
            (3, 'Pizza Pepperoni (Size M)', 'Xúc xích Ý, phô mai Mozzarella, sốt cà chua', 129000, 109000, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500', 30, 1, 850, 20),
            (3, 'Pizza Hải Sản', 'Tôm, mực, sốt Pesto xanh', 149000, None, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500', 20, 0, 790, 25),
            
            # Đồ uống
            (5, 'Trà Đào Cam Sả', 'Trà thơm ngát, cam tươi và sả đập dập', 35000, None, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500', 200, 1, 110, 5),
            (5, 'Matcha Latte', 'Trà xanh Nhật Bản pha sữa tươi béo ngậy', 45000, None, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=500', 100, 0, 180, 7),
        ]
        cursor.executemany("""
            INSERT INTO products (category_id, product_name, description, price, discount_price, image_url, stock_quantity, is_featured, calories, preparation_time) 
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, products)
        print(f"Đã nạp {len(products)} sản phẩm.")

        # 3. Nạp KHUYẾN MÃI (Promotions)
        expiry = datetime.datetime.now() + datetime.timedelta(days=30)
        promotions = [
            ('FASTFOOD10', 'percentage', 10.0, 150000.0, 50000.0, 'Giảm 10% cho đơn hàng từ 150k', expiry, 'all', None),
            ('FREESHIP', 'fixed', 15000.0, 100000.0, 15000.0, 'Miễn phí vận chuyển cho đơn hàng từ 100k', expiry, 'all', None),
            ('CHICKENDAY', 'percentage', 20.0, 0.0, 100000.0, 'Giảm 20% cho các món Gà Rán', expiry, 'category', '2'),
        ]
        cursor.executemany("""
            INSERT INTO promotions (promo_code, discount_type, discount_value, min_order_amount, max_discount_amount, description, expiry_date, target_type, target_ids) 
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, promotions)
        print(f"Đã nạp {len(promotions)} mã khuyến mãi.")

        # 4. Nạp ĐÁNH GIÁ MẪU (Reviews)
        reviews = [
            (1, 1, 5, 'Bánh burger bò rất ngon, thịt mềm và thơm!'),
            (2, 3, 4, 'Pizza ngon nhưng giao hàng hơi lâu một chút.'),
            (3, 8, 5, 'Trà đào cam sả cực kỳ thanh mát, độ ngọt vừa phải.'),
        ]
        cursor.executemany("INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (%s, %s, %s, %s)", reviews)
        
        # 5. Phản hồi đánh giá
        replies = [
            (1, 1, 'Cảm ơn bạn đã ủng hộ shop! Rất vui vì bạn thích món Burger Bò.'),
            (2, 1, 'Dạ shop xin lỗi vì sự chậm trễ ạ, shop sẽ cố gắng cải thiện thời gian giao hàng!'),
        ]
        cursor.executemany("INSERT INTO review_replies (review_id, user_id, reply_text) VALUES (%s, %s, %s)", replies)
        print("Đã nạp đánh giá và phản hồi mẫu.")

        db.commit()
        print("--- Hoàn tất nạp dữ liệu! ---")

    except Exception as e:
        print(f"Lỗi khi nạp dữ liệu: {e}")
        db.rollback()
    finally:
        cursor.close()
        db.close()

if __name__ == "__main__":
    seed_data()
