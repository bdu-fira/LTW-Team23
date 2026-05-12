import mysql.connector

db = mysql.connector.connect(
    host='127.0.0.1', user='root', password='', database='database_shop'
)
cursor = db.cursor()

# Check payment_status column type
cursor.execute("SHOW COLUMNS FROM orders WHERE Field IN ('payment_status', 'payment_proof_url', 'payment_method', 'applied_promo')")
print("=== Orders columns ===")
for row in cursor.fetchall():
    print(row)

# Check user_addresses table
cursor.execute("SHOW TABLES LIKE 'user_addresses'")
ua = cursor.fetchone()
print(f"\nuser_addresses table exists: {ua is not None}")

# Check recent orders
cursor.execute("SELECT order_id, payment_method, payment_status, payment_proof_url FROM orders ORDER BY order_id DESC LIMIT 3")
print("\n=== Recent orders ===")
for r in cursor.fetchall():
    print(r)

cursor.close()
db.close()
print("\nDone!")
