"""End-to-end backend API tests for Garments Inventory app (Express via FastAPI proxy)."""
import os
import time
import pytest
import requests

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://multi-store-pos-12.preview.emergentagent.com").rstrip("/")
API = f"{BASE}/api"

ADMIN_EMAIL = "admin@garments.local"
ADMIN_PASS = "Admin@123"
CASHIER_EMAIL = "cashier1@garments.local"
CASHIER_PASS = "Test@123"


@pytest.fixture(scope="session")
def admin_token():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASS}, timeout=15)
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "token" in data and "user" in data
    assert data["user"]["email"] == ADMIN_EMAIL
    assert data["user"]["role"] == "ADMIN"
    return data["token"]


@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


# ---------------- Health ----------------
class TestHealth:
    def test_health(self):
        r = requests.get(f"{API}/health", timeout=10)
        assert r.status_code == 200
        body = r.json()
        assert body.get("status") in ("ok", "healthy", "up") or body.get("ok") is True

    def test_health_seed(self):
        r = requests.get(f"{API}/health/seed", timeout=10)
        assert r.status_code == 200
        d = r.json()
        assert d["products"] >= 100
        assert d["users"] >= 12
        assert d["stores"] >= 8

    def test_health_db(self):
        r = requests.get(f"{API}/health/db", timeout=10)
        assert r.status_code == 200
        d = r.json()
        assert "products" in d or "userCount" in d or "users" in d


# ---------------- Auth ----------------
class TestAuth:
    def test_login_bad_password(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"}, timeout=10)
        assert r.status_code in (400, 401)

    def test_protected_endpoint_requires_token(self):
        r = requests.get(f"{API}/products", timeout=10)
        assert r.status_code == 401

    def test_auth_me(self, admin_headers):
        r = requests.get(f"{API}/auth/me", headers=admin_headers, timeout=10)
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL

    def test_cashier_login(self):
        r = requests.post(f"{API}/auth/login", json={"email": CASHIER_EMAIL, "password": CASHIER_PASS}, timeout=10)
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "CASHIER"


# ---------------- Master Data ----------------
class TestMasterData:
    def test_categories(self, admin_headers):
        r = requests.get(f"{API}/master/categories", headers=admin_headers, timeout=10)
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert isinstance(items, list) and len(items) > 0

    def test_brands(self, admin_headers):
        r = requests.get(f"{API}/master/brands", headers=admin_headers, timeout=10)
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert isinstance(items, list) and len(items) > 0

    def test_suppliers(self, admin_headers):
        r = requests.get(f"{API}/master/suppliers", headers=admin_headers, timeout=10)
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert isinstance(items, list) and len(items) >= 20

    def test_stores(self, admin_headers):
        r = requests.get(f"{API}/inventory/stores", headers=admin_headers, timeout=10)
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert isinstance(items, list) and len(items) >= 8


# ---------------- Products ----------------
class TestProducts:
    def test_products_list(self, admin_headers):
        r = requests.get(f"{API}/products?limit=10", headers=admin_headers, timeout=10)
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert len(items) > 0
        first = items[0]
        assert "id" in first
        assert "sku" in first or "barcode" in first or "name" in first

    def test_products_search(self, admin_headers):
        # get a product first
        r = requests.get(f"{API}/products?limit=1", headers=admin_headers, timeout=10)
        items = r.json().get("items", [])
        if items:
            name = items[0].get("name", "")[:5]
            if name:
                r2 = requests.get(f"{API}/products?search={name}", headers=admin_headers, timeout=10)
                assert r2.status_code == 200

    def test_products_pagination(self, admin_headers):
        r1 = requests.get(f"{API}/products?limit=10&page=1", headers=admin_headers, timeout=10)
        r2 = requests.get(f"{API}/products?limit=10&page=2", headers=admin_headers, timeout=10)
        assert r1.status_code == 200 and r2.status_code == 200


# ---------------- Inventory ----------------
class TestInventory:
    def test_warehouse_stock(self, admin_headers):
        r = requests.get(f"{API}/inventory/warehouse-stock", headers=admin_headers, timeout=15)
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert isinstance(items, list)

    def test_low_stock_filter(self, admin_headers):
        r = requests.get(f"{API}/inventory/warehouse-stock?lowStock=true", headers=admin_headers, timeout=15)
        assert r.status_code == 200

    def test_store_stock(self, admin_headers):
        # first get a store id
        rs = requests.get(f"{API}/inventory/stores", headers=admin_headers, timeout=10)
        body = rs.json()
        stores = body.get("items", body) if isinstance(body, dict) else body
        store_id = stores[0]["id"]
        r = requests.get(f"{API}/inventory/store-stock?storeId={store_id}", headers=admin_headers, timeout=15)
        assert r.status_code == 200


# ---------------- Transfers ----------------
class TestTransfers:
    def test_transfers_list(self, admin_headers):
        r = requests.get(f"{API}/transfers", headers=admin_headers, timeout=10)
        assert r.status_code == 200
        data = r.json()
        items = data.get("items", data) if isinstance(data, dict) else data
        assert isinstance(items, list) and len(items) > 0

    def test_transfer_detail(self, admin_headers):
        r = requests.get(f"{API}/transfers?limit=20", headers=admin_headers, timeout=10)
        items = r.json().get("items", []) if isinstance(r.json(), dict) else r.json()
        draft = next((t for t in items if t.get("status") == "DRAFT"), items[0])
        tid = draft["id"]
        rd = requests.get(f"{API}/transfers/{tid}", headers=admin_headers, timeout=10)
        assert rd.status_code == 200
        detail = rd.json()
        assert "items" in detail or "lineItems" in detail or "transferItems" in detail

    def test_transfer_workflow_status_change(self, admin_headers):
        # find a DRAFT transfer, move it to REQUESTED, then APPROVED
        r = requests.get(f"{API}/transfers?limit=50", headers=admin_headers, timeout=10)
        body = r.json()
        items = body.get("items", body) if isinstance(body, dict) else body
        draft = next((t for t in items if t.get("status") == "DRAFT"), None)
        if not draft:
            pytest.skip("No DRAFT transfer available")
        tid = draft["id"]
        for next_status in ("REQUESTED", "APPROVED", "IN_TRANSIT"):
            rs = requests.post(f"{API}/transfers/{tid}/status", headers=admin_headers,
                               json={"status": next_status}, timeout=15)
            assert rs.status_code == 200, f"Transition to {next_status} failed: {rs.status_code} {rs.text[:200]}"
            assert rs.json().get("status") == next_status


# ---------------- Purchases ----------------
class TestPurchases:
    def test_purchases_list(self, admin_headers):
        r = requests.get(f"{API}/purchases", headers=admin_headers, timeout=10)
        assert r.status_code == 200
        items = r.json().get("items", r.json()) if isinstance(r.json(), dict) else r.json()
        assert isinstance(items, list) and len(items) > 0

    def test_purchase_detail(self, admin_headers):
        r = requests.get(f"{API}/purchases?limit=1", headers=admin_headers, timeout=10)
        items = r.json().get("items", []) if isinstance(r.json(), dict) else r.json()
        pid = items[0]["id"]
        rd = requests.get(f"{API}/purchases/{pid}", headers=admin_headers, timeout=10)
        assert rd.status_code == 200


# ---------------- Sales / POS ----------------
class TestSales:
    def test_sales_list(self, admin_headers):
        r = requests.get(f"{API}/sales?limit=5", headers=admin_headers, timeout=10)
        assert r.status_code == 200
        items = r.json().get("items", r.json()) if isinstance(r.json(), dict) else r.json()
        assert isinstance(items, list) and len(items) > 0

    def test_sale_detail(self, admin_headers):
        r = requests.get(f"{API}/sales?limit=1", headers=admin_headers, timeout=10)
        items = r.json().get("items", []) if isinstance(r.json(), dict) else r.json()
        if items:
            sid = items[0]["id"]
            rd = requests.get(f"{API}/sales/{sid}", headers=admin_headers, timeout=10)
            assert rd.status_code == 200

    def test_pos_checkout_creates_sale(self, admin_headers):
        # pick a store-stock entry to ensure we have stock
        rs = requests.get(f"{API}/inventory/stores", headers=admin_headers, timeout=10)
        body = rs.json()
        stores = body.get("items", body) if isinstance(body, dict) else body
        store_id = stores[0]["id"]
        ss = requests.get(f"{API}/inventory/store-stock?storeId={store_id}", headers=admin_headers, timeout=15)
        ssbody = ss.json()
        stocks = ssbody.get("items", ssbody) if isinstance(ssbody, dict) else ssbody
        stocked = next((s for s in stocks if (s.get("quantity") or 0) > 0), None)
        assert stocked, "No store stock available to test POS"
        product_id = stocked.get("productId") or stocked.get("product", {}).get("id")
        price = stocked.get("product", {}).get("sellingPrice") or stocked.get("product", {}).get("price") or 100
        payload = {
            "storeId": store_id,
            "items": [{"productId": product_id, "quantity": 1, "price": float(price)}],
            "paymentMode": "CASH",
        }
        r = requests.post(f"{API}/sales", headers=admin_headers, json=payload, timeout=20)
        assert r.status_code in (200, 201), f"Sale create failed: {r.status_code} {r.text[:300]}"
        sale = r.json()
        assert "id" in sale
        assert sale.get("invoiceNo", "").startswith("INV-")


# ---------------- Reports ----------------
class TestReports:
    @pytest.mark.parametrize("path", [
        "/reports/inventory-valuation",
        "/reports/sales-by-store",
        "/reports/sales-by-product",
        "/reports/low-stock",
        "/reports/dead-stock",
        "/reports/purchase-analysis",
    ])
    def test_report_endpoint(self, admin_headers, path):
        r = requests.get(f"{API}{path}", headers=admin_headers, timeout=20)
        assert r.status_code == 200, f"{path} -> {r.status_code} {r.text[:200]}"


# ---------------- Dashboard / KPIs ----------------
class TestDashboard:
    def test_dashboard_kpis(self, admin_headers):
        r = requests.get(f"{API}/reports/dashboard", headers=admin_headers, timeout=15)
        assert r.status_code == 200, f"{r.status_code} {r.text[:200]}"
        d = r.json()
        # spot-check KPI keys
        assert isinstance(d, dict) and len(d) > 0


# ---------------- Users / Audit ----------------
class TestUsersAudit:
    def test_users_list(self, admin_headers):
        r = requests.get(f"{API}/users", headers=admin_headers, timeout=10)
        assert r.status_code == 200
        items = r.json().get("items", r.json()) if isinstance(r.json(), dict) else r.json()
        assert isinstance(items, list) and len(items) >= 12

    def test_audit_logs(self, admin_headers):
        r = requests.get(f"{API}/reports/audit", headers=admin_headers, timeout=10)
        assert r.status_code == 200
