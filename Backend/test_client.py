from fastapi.testclient import TestClient
from main import sio_app

client = TestClient(sio_app)
response = client.post("/orders/15/cancel", json={"cancel_reason": "test", "cancelled_by": "customer"})
print("Status:", response.status_code)
print("Response:", response.text)
