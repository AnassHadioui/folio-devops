# Folio interview guide

## Problem and stack

Folio demonstrates the lifecycle of borrowing a library book and resolves competition for limited stock. Flask offers a lightweight JSON API, MySQL provides relational storage and transactions, Nginx serves the frontend and proxies API calls, and Docker Compose coordinates all three services.

## Architecture and implementation

The browser contacts Nginx, which forwards API calls to Flask. Flask executes parameterized SQL against MySQL. A volume stores database files. Health checks make dependent services wait for readiness. A book row is locked during reservation creation, then active reservations are counted before inserting a new row. Status transitions are validated, and stock becomes available on cancellation or return.

## Challenges and testing

The last available copy can receive competing requests. The existing transaction and row lock serialize these requests. The publication copy requires explicit passwords, limits exposure to loopback and includes validation tests and a smoke test for concurrent reservations. Historical screenshots demonstrate the original lab. Current checks are recorded in the verification report.

## Managerial questions

1. What did you build? A local library reservation demo with three cooperating services.
2. Why choose this problem? Limited inventory gives a practical example of database consistency.
3. How do you handle defects? Reproduce them with requests, isolate the service, fix and retest.
4. How would you deploy it for real users? Add authentication, TLS, managed secrets, backups and monitoring.
5. What did you learn? Container readiness, persistence and concurrency require explicit design.

## Technical questions

1. Why Nginx? It serves static assets and gives the browser one entry point for the API.
2. Why MySQL row locks? They serialize competing updates to the same book within transactions.
3. What does HTTP 409 mean? A request conflicts with current stock or reservation state.
4. How does Compose networking work? Services resolve each other by service name on their shared network.
5. How do volumes work? A named volume survives service container recreation and stores MySQL files.
