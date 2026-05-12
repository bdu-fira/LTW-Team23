import urllib.request
try:
    with urllib.request.urlopen("http://127.0.0.1:8000/admin/orders") as f:
        print("Status:", f.status)
        print("Response:", f.read().decode("utf-8")[:100])
except urllib.error.HTTPError as e:
    print("Status:", e.code)
    print("Response:", e.read().decode("utf-8")[:100])
except Exception as e:
    print("Error:", e)
