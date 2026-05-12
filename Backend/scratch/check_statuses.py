import mysql.connector

def check_orders():
    try:
        db = mysql.connector.connect(
            host="127.0.0.1",
            user="root",
            password="",
            database="database_shop"
        )
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT order_id, order_status, order_number FROM orders LIMIT 10")
        rows = cursor.fetchall()
        print("=== Recent Orders Status ===")
        for row in rows:
            print(f"ID: {row['order_id']}, Status: '{row['order_status']}', Num: {row['order_number']}")
        
        cursor.execute("SELECT DISTINCT order_status FROM orders")
        statuses = cursor.fetchall()
        print("\n=== Unique Statuses ===")
        for s in statuses:
            print(f"'{s['order_status']}'")
            
        db.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    check_orders()
