Store event datetimes as UTC instants

Date: 2026-08-04
Status: Accepted

## Context

Timeline pagination buckets by month server-side while the client
groups by local time. Refill dates were being written as instants by
the picker, filter dates as UTC-midnight floating values by
z.coerce.date, and windows in container-local UTC — three implicit
models that disagreed at month boundaries.

Considered floating datetimes (wall clock stored as UTC). Rejected:
loses the true instant irrecoverably, and a fleet portal will need
cross-zone rendering.

## Decision

Event dates stay UTC instants. Client sends boundary instants for
startDate/endDate filters. Endpoints with server-decided boundaries
(timeline windows, months index) take an IANA `tz` param and use
@date-fns/tz.

## Consequences

Cannot show "when it happened there" until we add `dateTz`. Backfill
for existing rows would have to guess from user country, so add it
before the fleet portal ships.
