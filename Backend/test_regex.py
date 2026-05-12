from main import app

for route in app.routes:
    if getattr(route, "path", "") == "/orders/{order_id}/cancel":
        print("Path:", route.path)
        print("Methods:", route.methods)
        print("Path Regex:", route.path_regex.pattern)
