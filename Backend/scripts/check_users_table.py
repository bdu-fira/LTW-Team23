import mysql.connector

db = mysql.connector.connect(host='localhost', user='root', password='', database='database_shop')
cursor = db.cursor(dictionary=True)

print("---USERS TABLE STRUCTURE---")
cursor.execute('DESCRIBE users')
for r in cursor.fetchall():
    print(r)

db.close()
