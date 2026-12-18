import unittest
from unittest.mock import patch

from app import app


class ValidationTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    @patch("app.database")
    def test_invalid_reservation_payloads(self, database):
        for data in ([], {}, {"book_id": True, "reader": "A"},
                     {"book_id": 1, "reader": " "}):
            with self.subTest(data=data):
                self.assertEqual(self.client.post("/api/reservations", json=data).status_code, 400)
        database.assert_not_called()

    @patch("app.database")
    def test_invalid_update(self, database):
        response = self.client.put("/api/reservations/1", json={"reader": "A", "status": "unknown"})
        self.assertEqual(response.status_code, 400)
        database.assert_not_called()


if __name__ == "__main__":
    unittest.main()
