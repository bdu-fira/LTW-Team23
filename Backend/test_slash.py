import urllib.request
import json

data = json.dumps({"cancel_reason": "test", "cancelled_by": "customer"}).encode("utf-8")
req = urllib.request.Request("http://127.0.0.1:8000/orders/15/cancel/", data=data, headers={"Content-Type": "application/json"}, method="POST")

try:
    with urllib.request.urlopen(req) as f:
        print("Status:", f.status)
        print("Response:", f.read().decode("utf-8"))
except urllib.error.HTTPError as e:
    print("Status:", e.code)
    print("Response:", e.read().decode("utf-8"))
except Exception as e:
    print("Error:", e)
