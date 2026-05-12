import mysql.connector
db = mysql.connector.connect(host='localhost', user='root', password='', database='database_shop')
cursor = db.cursor()
try:
    cursor.execute('ALTER TABLE orders ADD COLUMN payment_method VARCHAR(50) DEFAULT "cod"')
except Exception as e: print(e)
db.commit()
print('Done!')
