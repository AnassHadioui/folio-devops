# Verification — 18 December 2026

- Docker Compose configuration validated and both application images built successfully.
- MySQL, Flask/Gunicorn and Nginx started in the isolated `folio-portfolio-check` project.
- Python unit tests: 2 passed. Python compilation and JavaScript syntax check passed.
- Live HTTP smoke test passed: health, catalogue, concurrent last-copy reservation, collection, return, deletion and restored availability.
- Frontend returned HTTP 200 on port 18181.
- Fresh persistence check passed. A synthetic reservation survived `docker compose down` followed by `up` with the named MySQL volume retained. The reservation was then cancelled and removed. Historical volume-reset screenshots remain preserved.
- Redacted Gitleaks Git-history scan found no leaks.
