import os
from contextlib import contextmanager

import mysql.connector
from flask import Flask, jsonify, request

app = Flask(__name__)

TRANSITIONS = {
    "reserved": {"reserved", "collected", "cancelled"},
    "collected": {"collected", "returned"},
    "returned": {"returned"},
    "cancelled": {"cancelled"},
}
RESERVATIONS = """
    SELECT r.id, r.book_id, r.reader, r.status, r.created_at, b.title, b.author
    FROM reservations AS r JOIN books AS b ON b.id = r.book_id
"""


@contextmanager
def database():
    with mysql.connector.connect(
        host=os.environ.get("DB_HOST", "db"),
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        database=os.environ["DB_NAME"],
        connection_timeout=4,
    ) as connection:
        connection.start_transaction(isolation_level="READ COMMITTED")
        with connection.cursor(dictionary=True) as cursor:
            yield cursor
        connection.commit()


@app.errorhandler(mysql.connector.Error)
def database_error(error):
    app.logger.error("Database operation failed: %s", error)
    return failure("Base de données indisponible.", 503)


def failure(message, status):
    return jsonify(error=message), status


def reader_name(data):
    reader = data.get("reader")
    if isinstance(reader, str) and 1 <= len(reader.strip()) <= 100:
        return reader.strip()
    return None


def reservation(cursor, reservation_id):
    cursor.execute(RESERVATIONS + " WHERE r.id = %s", (reservation_id,))
    return cursor.fetchone()


def lock_book(cursor, book_id):
    cursor.execute("SELECT copies FROM books WHERE id = %s FOR UPDATE", (book_id,))
    return cursor.fetchone()


@app.get("/api/health")
def health():
    with database() as cursor:
        cursor.execute("SELECT 1 FROM books LIMIT 1")
        cursor.fetchone()
    return jsonify(status="ok")


@app.get("/api/books")
def books():
    with database() as cursor:
        cursor.execute("""
            SELECT b.id, b.title, b.author, b.category, b.description, b.cover, b.copies,
                   b.copies - COUNT(r.id) AS available
            FROM books AS b
            LEFT JOIN reservations AS r ON r.book_id = b.id
                AND r.status IN ('reserved', 'collected')
            GROUP BY b.id
            ORDER BY b.id
        """)
        return jsonify(cursor.fetchall())


@app.get("/api/reservations")
def reservations():
    with database() as cursor:
        cursor.execute(RESERVATIONS + " ORDER BY r.id DESC")
        return jsonify(cursor.fetchall())


@app.post("/api/reservations")
def create():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return failure("Données invalides.", 400)
    book_id = data.get("book_id")
    reader = reader_name(data)
    if type(book_id) is not int or not 1 <= book_id <= 2147483647 or reader is None:
        return failure("Sélectionnez un livre et renseignez votre nom.", 400)

    with database() as cursor:
        book = lock_book(cursor, book_id)
        if book is None:
            return failure("Livre introuvable.", 404)
        cursor.execute("""
            SELECT COUNT(*) AS occupied FROM reservations
            WHERE book_id = %s AND status IN ('reserved', 'collected')
        """, (book_id,))
        if cursor.fetchone()["occupied"] >= book["copies"]:
            return failure("Tous les exemplaires sont déjà réservés ou empruntés.", 409)
        cursor.execute("INSERT INTO reservations (book_id, reader) VALUES (%s, %s)", (book_id, reader))
        return jsonify(reservation(cursor, cursor.lastrowid)), 201


@app.put("/api/reservations/<int:reservation_id>")
def update(reservation_id):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return failure("Données invalides.", 400)
    reader = reader_name(data)
    status = data.get("status")
    if reader is None or not isinstance(status, str) or status not in TRANSITIONS:
        return failure("Renseignez un nom et un statut valides.", 400)

    with database() as cursor:
        current = reservation(cursor, reservation_id)
        if current is None:
            return failure("Réservation introuvable.", 404)
        lock_book(cursor, current["book_id"])
        current = reservation(cursor, reservation_id)
        if current is None:
            return failure("Réservation introuvable.", 404)
        if status not in TRANSITIONS[current["status"]]:
            return failure("Ce changement de statut est impossible.", 409)
        cursor.execute("UPDATE reservations SET reader = %s, status = %s WHERE id = %s",
                       (reader, status, reservation_id))
        return jsonify(reservation(cursor, reservation_id))


@app.delete("/api/reservations/<int:reservation_id>")
def delete(reservation_id):
    with database() as cursor:
        cursor.execute("""
            DELETE FROM reservations
            WHERE id = %s AND status IN ('cancelled', 'returned')
        """, (reservation_id,))
        if cursor.rowcount:
            return "", 204
        if reservation(cursor, reservation_id):
            return failure("Annulez la réservation ou enregistrez le retour avant de la supprimer.", 409)
        return failure("Réservation introuvable.", 404)
