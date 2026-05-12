-- database_shop - Rich Data Seeder
-- Developed by FastFood Pro System

USE `database_shop`;

-- 1. CLEAN UP (Dọn dẹp lại dữ liệu cũ để tránh trùng lặp)
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `order_items`;
TRUNCATE TABLE `cart_items`;
TRUNCATE TABLE `reviews`;
TRUNCATE TABLE `review_replies`;
DELETE FROM `products`;
ALTER TABLE `products` AUTO_INCREMENT = 1;
DELETE FROM `categories`;
ALTER TABLE `categories` AUTO_INCREMENT = 1;
SET FOREIGN_KEY_CHECKS = 1;

-- 2. SEED CATEGORIES (Thiết lập danh mục chuyên nghiệp)
INSERT INTO `categories` (`category_id`, `category_name`, `description`, `image_url`) VALUES
(1, 'Burger Đặc Chỗ', 'Burger bò Mỹ nướng lửa hồng với sốt đặc biệt', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600'),
(2, 'Gà Rán Giòn', 'Gà tươi tẩm bột chiên giòn tan, mọng nước', 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600'),
(3, 'Mì Ý & Pizza', 'Hương vị Italia thủ công tinh tế', 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=600'),
(4, 'Salad Tươi', 'Rau xanh hữu cơ kết hợp sốt healthy', 'https://images.unsplash.com/photo-1551248429-40975aa4de74?w=600'),
(5, 'Món Ăn Kèm', 'Khoai tây, phô mai và snacks hấp dẫn', 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=600'),
(6, 'Đồ Uống Giải Khát', 'Nước ngọt, nước ép và trà trái cây', 'https://images.unsplash.com/photo-1546039907-7fa05f864c02?w=600'),
(7, 'Cà Phê & Trà', 'Cà phê rang mộc và trà sữa đặc trưng', 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600'),
(8, 'Tráng Miệng Ngọt', 'Bánh ngọt, kem và sữa chua mát lạnh', 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600');

-- 3. SEED PRODUCTS (Cập nhật 32+ sản phẩm đa dạng)
-- [Category 1: Burgers]
INSERT INTO `products` (`category_id`, `product_name`, `description`, `price`, `discount_price`, `calories`, `preparation_time`, `is_featured`, `is_available`, `image_url`) VALUES
(1, 'Double Cheese Monster', '2 tầng bò Wagyu, phô mai Cheddar chảy, hành tây caramel', 125000, 110000, 850, 12, 1, 1, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600'),
(1, 'King of Bacon', 'Thịt xông khói áp chảo giòn, bò nướng, sốt BBQ khói', 95000, NULL, 780, 10, 0, 1, 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=600'),
(1, 'Chicken Caesar Burger', 'Ức gà nướng thảo mộc, xà lách Romaine, sốt Caesar', 79000, 69000, 450, 8, 0, 1, 'https://images.unsplash.com/photo-1615485244952-068343bc553b?w=600'),
(1, 'Hawaiian Sunshine', 'Dứa nướng, bò Úc, phô mai và sốt mật ong cay', 89000, NULL, 620, 10, 1, 1, 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=600');

-- [Category 2: Fried Chicken]
INSERT INTO `products` (`category_id`, `product_name`, `description`, `price`, `discount_price`, `calories`, `preparation_time`, `is_featured`, `is_available`, `image_url`) VALUES
(2, 'Combo Gà Giòn 3 Miếng', '3 miếng gà truyền thống lớn, kèm sốt tương ớt đặc biệt', 115000, 99000, 950, 15, 1, 1, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600'),
(2, 'Cánh Gà Sốt Cay Hàn Quốc', '6 cánh gà tẩm sốt Gochujang cay nồng chuẩn vị', 85000, NULL, 600, 12, 0, 1, 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=600'),
(2, 'Gà Popcorn Lắc Phô Mai', 'Gà viên nhỏ vừa ăn, lắc bột phô mai béo ngậy', 45000, NULL, 350, 5, 0, 1, 'https://images.unsplash.com/photo-1606728035253-49e8a23146de?w=600'),
(2, 'Đùi Gà Sốt Mắm Tỏi', 'Đùi gà lớn tẩm nước mắm kẹo tỏi ớt truyền thống', 42000, 39000, 420, 10, 0, 1, 'https://images.unsplash.com/photo-1623961990059-28355ec3516a?w=600');

-- [Category 3: Pasta & Pizza]
INSERT INTO `products` (`category_id`, `product_name`, `description`, `price`, `discount_price`, `calories`, `preparation_time`, `is_featured`, `is_available`, `image_url`) VALUES
(3, 'Pasta Carbonara Classic', 'Mì Ý sốt kem trứng, thịt xông khói và phô mai Parmesan', 89000, 79000, 680, 15, 1, 1, 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=600'),
(3, 'Pasta Hải Sản Sốt Cà', 'Tôm, mực tươi nấu cùng cà rốt, cà chua và thảo mộc', 115000, NULL, 550, 18, 0, 1, 'https://images.unsplash.com/photo-1563379926898-05f4575a4538?w=600'),
(3, 'Pizza Pepperoni Size M', 'Đế bánh thủ công, xúc xích Pepperoni và phô mai Mozzarella', 159000, 129000, 1200, 20, 1, 1, 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600'),
(3, 'Pizza Rau Củ Nướng', 'Ớt chuông, oliu, nấm tươi và phô mai Mozzarella', 139000, NULL, 950, 15, 0, 1, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600');

-- [Category 4: Salads]
INSERT INTO `products` (`category_id`, `product_name`, `description`, `price`, `discount_price`, `calories`, `preparation_time`, `is_featured`, `is_available`, `image_url`) VALUES
(4, 'Salad Caesar Tôm nướng', 'Xà lách tươi, tôm áp chảo, bánh mì bơ tỏi và sốt truyền thống', 75000, 65000, 320, 10, 1, 1, 'https://images.unsplash.com/photo-1551248429-40975aa4de74?w=600'),
(4, 'Salad Bơ Trứng Healthy', 'Bơ sáp, trứng lòng đào, hạt chia và sốt mè rang', 69000, NULL, 380, 8, 0, 1, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600'),
(4, 'Green Garden Salad', 'Rau xanh hỗn hợp theo mùa, dưa chuột và sốt giấm Ý', 45000, NULL, 150, 5, 0, 1, 'https://images.unsplash.com/photo-1606755962773-b3233055620b?w=600'),
(4, 'Salad Gà Nướng Mè', 'Gà nướng ngũ vị, cà rốt bào sợi và sốt lạc', 62000, 59000, 410, 10, 0, 1, 'https://images.unsplash.com/photo-1506084868730-342b1f851505?w=600');

-- [Category 5: Sides]
INSERT INTO `products` (`category_id`, `product_name`, `description`, `price`, `discount_price`, `calories`, `preparation_time`, `is_featured`, `is_available`, `image_url`) VALUES
(5, 'Khoai Tây Chắc Phô Mai', 'Khoai tây chiên phủ lớp phô mai nóng hổi đậm đà', 49000, NULL, 450, 5, 1, 1, 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=600'),
(5, 'Phô Mai Que Ghiền', '5 thanh phô mai Mozzarella kéo sợi vàng giòn', 42000, 39000, 520, 6, 0, 1, 'https://images.unsplash.com/photo-1534939561126-755ecf158d9d?w=600'),
(5, 'Vòng Hành Tây Chiên Xù', 'Hành tây ngọt bọc bột chiên xù, giòn rụm', 35000, NULL, 280, 5, 0, 1, 'https://images.unsplash.com/photo-1639122612239-c133a77dc9a7?w=600'),
(5, 'Soup Bí Đỏ Kem Tươi', 'Soup bí đỏ nghiền mịn, thơm mùi bơ và kem béo', 55000, NULL, 220, 8, 0, 1, 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=600');

-- [Category 6: Drinks]
INSERT INTO `products` (`category_id`, `product_name`, `description`, `price`, `discount_price`, `calories`, `preparation_time`, `is_featured`, `is_available`, `image_url`) VALUES
(6, 'Trà Đào Cam Sả', 'Trà đen thơm lừng đào tươi, cam vàng và sả cây', 42000, 35000, 180, 5, 1, 1, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600'),
(6, 'Nước Ép Dưa Hấu', 'Dưa hấu tươi nguyên chất, không đường hóa học', 35000, NULL, 120, 3, 0, 1, 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600'),
(6, 'Sinh Tố Việt Quất', 'Việt quất tươi xay cùng sữa chua mát lạnh', 55000, NULL, 280, 5, 0, 1, 'https://images.unsplash.com/photo-1610970881699-44a5587cabec?w=600'),
(6, 'Soda Chanh Bạc Hà', 'Thức uống giải nhiệt đỉnh cao với lá bạc hà tươi', 32000, NULL, 90, 3, 0, 1, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600');

-- [Category 7: Coffee & Tea]
INSERT INTO `products` (`category_id`, `product_name`, `description`, `price`, `discount_price`, `calories`, `preparation_time`, `is_featured`, `is_available`, `image_url`) VALUES
(7, 'Cà Phê Muối Kem Béo', 'Hương vị cà phê đậm đà kết hợp lớp kem muối độc đáo', 39000, 35000, 250, 5, 1, 1, 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600'),
(7, 'Matcha Latte Latte', 'Bột trà xanh Nhật Bản hòa quyện sữa tươi thanh trùng', 45000, NULL, 210, 5, 0, 1, 'https://images.unsplash.com/photo-1515824918232-4d0d00f77271?w=600'),
(7, 'Trà Sữa Khoai Môn', 'Trà sữa đậm vị khoai môn, kèm trân châu đen dai giòn', 45000, NULL, 480, 5, 0, 1, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=600'),
(7, 'Bạc Xỉu Sài Gòn', 'Nhiều sữa ít cà phê, hương vị truyền thống Sài Gòn', 29000, NULL, 190, 3, 0, 1, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600');

-- [Category 8: Desserts]
INSERT INTO `products` (`category_id`, `product_name`, `description`, `price`, `discount_price`, `calories`, `preparation_time`, `is_featured`, `is_available`, `image_url`) VALUES
(8, 'Tiramisu Italia', 'Cốt bánh cà phê, lớp kem Mascarpone và bột cacao', 65000, 55000, 420, 2, 1, 1, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600'),
(8, 'Bánh Phô Mai Nướng', 'Cheesecake nướng truyền thống, cốt bánh mịn tan', 59000, NULL, 480, 2, 0, 1, 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600'),
(8, 'Chè Khúc Bạch Hạnh Nhân', 'Thạch kem sữa béo ngậy, hạnh nhân rang và nhãn lồng', 45000, NULL, 320, 5, 0, 1, 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600'),
(8, 'Mousse Dâu Tây', 'Bánh mousse vị dâu chua ngọt, đẹp mắt và thanh nhẹ', 52000,NULL, 290, 2, 0, 1, 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600');

-- 4. SEED VOUCHERS (Thêm mã giảm giá mẫu)
INSERT INTO `promotions` (`promo_code`, `discount_type`, `discount_value`, `min_order_amount`, `description`, `is_active`) VALUES
('GIAM10', 'percentage', 10, 100000, 'Giảm giá 10% cho đơn hàng từ 100k', 1),
('FREESHIP', 'fixed', 15000, 50000, 'Miễn phí vận chuyển cho đơn hàng từ 50k', 1),
('TANTHU', 'fixed', 50000, 200000, 'Ưu đãi khách hàng mới: Giảm ngay 50k', 1);

-- 5. SEED REVIEWS (Thêm đánh giá mẫu)
-- Đánh giá cho Double Cheese Monster (ID: 1)
INSERT INTO `reviews` (`user_id`, `product_id`, `rating`, `comment`, `status`, `admin_reply`) VALUES
(1, 1, 5, 'Bánh cực kỳ ngon, thịt bò mềm và mọng nước. Phô mai chảy nhìn rất hấp dẫn!', 'approved', 'Cảm ơn bạn đã ủng hộ FastFood Pro! Rất vui vì bạn hài lòng với món Double Cheese Monster của chúng tôi.'),
(2, 1, 4, 'Burger ngon, nhưng giao hàng hơi lâu một chút. Mong shop cải thiện tốc độ giao hàng.', 'approved', 'Dạ shop xin lỗi vì sự bất tiện này. Shop sẽ cố gắng cải thiện tốc độ giao hàng nhanh hơn ạ!');

-- 6. SEED REPLIES (Thêm phản hồi mẫu từ người dùng)
-- Giả sử review_id 1 là của user 1 cho sản phẩm 1
-- Chúng ta sẽ chèn vào review_replies
INSERT INTO `review_replies` (`review_id`, `user_id`, `reply_text`) VALUES
(1, 2, 'Công nhận món này đỉnh thật bác ạ, tui cũng mới ăn xong!'),
(2, 1, 'Cảm ơn admin đã ghi nhận góp ý ạ.');

-- 7. SUMMARY MESSAGE
-- Hệ thống Database đã được khởi tạo lại với 8 danh mục, 32 sản phẩm, 3 voucher và các đánh giá mẫu.
