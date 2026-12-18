"""Run against a fresh, isolated Folio Compose project with its seed catalogue."""
import concurrent.futures
import json
import os
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = os.environ.get("FOLIO_URL", "http://localhost:8080")


def call(method, path, data=None):
    body = json.dumps(data).encode() if data is not None else None
    request = Request(BASE + path, data=body, method=method, headers={"Content-Type": "application/json"})
    try:
        with urlopen(request, timeout=10) as response:
            return response.status, json.loads(response.read()) if response.status != 204 else None
    except HTTPError as error:
        return error.code, json.loads(error.read())


assert call("GET", "/api/health")[0] == 200
status, books = call("GET", "/api/books")
assert status == 200
book = next(book for book in books if book["title"] == "Dune")
assert book["available"] == 1, "Use a fresh demo database with one available copy of Dune"
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
    results = list(executor.map(lambda reader: call("POST", "/api/reservations", {"book_id": book["id"], "reader": reader}), ["Smoke A", "Smoke B"]))
assert sorted(status for status, _ in results) == [201, 409], results
created = next(data for status, data in results if status == 201)
path = f"/api/reservations/{created['id']}"
assert call("DELETE", path)[0] == 409
assert call("PUT", path, {"reader": created["reader"], "status": "collected"})[0] == 200
assert call("PUT", path, {"reader": created["reader"], "status": "returned"})[0] == 200
assert call("DELETE", path)[0] == 204
assert next(item for item in call("GET", "/api/books")[1] if item["id"] == book["id"])["available"] == 1
print("Health, catalogue, concurrent reservation, lifecycle and stock restoration passed.")
