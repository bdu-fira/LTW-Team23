from main import app

print("Registered routes:")
for route in app.routes:
    if "orders" in getattr(route, "path", ""):
        print(f"{getattr(route, 'methods', 'unknown')} {getattr(route, 'path', 'unknown')}")
