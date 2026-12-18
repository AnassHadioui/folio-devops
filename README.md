# Folio — Library reservation and Docker Compose lab

Folio is an academic library demo. Readers reserve books while staff record collection, return and cancellation. The original French interface and demonstration material are preserved.

## Architecture

```mermaid
graph LR
    Browser -->|HTTP 8080| Nginx
    Nginx -->|/api| Flask
    Flask -->|SQL| MySQL
    MySQL --> Volume[Persistent volume]
```

Nginx serves static HTML, CSS and JavaScript and proxies API requests to Flask/Gunicorn. MySQL is internal to the Compose network. Compose health checks gate dependent services, and a named volume persists the catalogue and reservations.

## Run locally

Requirements are Docker Desktop with Linux containers and Compose. Copy `.env.example` to `.env`, assign unique, non-empty values to both passwords, then execute:

```powershell
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
```

Visit http://localhost:8080. Only the loopback interface is published. This is a local classroom demonstration without user accounts or staff authentication. The seed SQL creates eight titles and two example reservations.

## Features and API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check database connectivity |
| GET | `/api/books` | Catalogue and available copies |
| GET | `/api/reservations` | Reservation register |
| POST | `/api/reservations` | Reserve an available copy |
| PUT | `/api/reservations/{id}` | Update reader or permitted status |
| DELETE | `/api/reservations/{id}` | Remove returned or cancelled record |

The backend validates JSON input, uses parameterized SQL, and locks the parent book row before checking stock. Concurrent requests for the last copy are serialized. A rejected request returns HTTP 409. Reservation states follow reserved → collected → returned or reserved → cancelled.

## Testing

Install Python dependencies from `backend/requirements.txt` and run `python -m unittest discover -s backend -v`. With a fresh demo database running, `python backend/smoke.py` checks health, catalogue, competing requests, collection, return, deletion and available stock restoration. Set `FOLIO_URL` when using a different port. Run `docker compose down` to stop containers while preserving the volume.

## Lessons learned

Service discovery uses Compose DNS names. Container startup and readiness are different concerns. Transactions and row locks protect stock integrity, while volumes retain data across container recreation. Environment variables supply local database credentials.

Original [screenshots and demonstration notes](captures/README.md) and [French presentation guide](SOUTENANCE.md) provide background from the earlier lab.
