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
cursor = db.cursor(dictionary=True)

cursor.execute('SELECT product_id, product_name, price, image_url, category_id FROM products')
for r in cursor.fetchall():
    print(f"ID:{r['product_id']} | {r['product_name']} | {r['price']} | img:{r['image_url']} | cat:{r['category_id']}")

print("---CATEGORIES---")
cursor.execute('SELECT * FROM categories')
for r in cursor.fetchall():
    print(f"ID:{r['category_id']} | {r['category_name']}")

print("---TABLE STRUCTURE---")
cursor.execute('DESCRIBE products')
for r in cursor.fetchall():
    print(r)

db.close()
