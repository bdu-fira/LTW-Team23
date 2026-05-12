import mysql.connector

def get_schema_info():
    try:
        db = mysql.connector.connect(
            host="127.0.0.1",
            user="root",
            password="",
            database="database_shop",
            auth_plugin='mysql_native_password'
        )
        cursor = db.cursor()
        
        # Get tables
        cursor.execute("SHOW TABLES")
        tables = [t[0] for t in cursor.fetchall()]
        
        for table in tables:
            print(f"\nTable: {table}")
            # Get columns
            cursor.execute(f"DESCRIBE {table}")
            cols = cursor.fetchall()
            for col in cols:
                print(f"  Col: {col[0]} ({col[1]}) {col[3]}")
                
            # Get Foreign Keys
            cursor.execute(f"""
                SELECT 
                    COLUMN_NAME, 
                    REFERENCED_TABLE_NAME, 
                    REFERENCED_COLUMN_NAME 
                FROM 
                    INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
                WHERE 
                    TABLE_NAME = '{table}' AND 
                    TABLE_SCHEMA = 'database_shop' AND 
                    REFERENCED_TABLE_NAME IS NOT NULL
            """)
            fks = cursor.fetchall()
            if fks:
                for fk in fks:
                    print(f"  FK: {fk[0]} -> {fk[1]}({fk[2]})")
            else:
                print("  FK: None")
        
        cursor.close()
        db.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    get_schema_info()
