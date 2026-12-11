# Draft / Publish architecture patterns

General patterns for authorable entities whose published form must stay immutable while authors keep editing.

## 1. Archetypes

| Dimension | A — Root + Version table | B — Same-table published copies | C — Root + JSONB draft |
| --- | --- | --- | --- |
| Shape | Root (identity, `DraftVersionId`, `PublishedVersionId`) + `*Version` rows owning the content graph | Authoring row + copy rows in the same table (`Status = PublishedCopy`, `OriginalId`), root holds `PublishedId` | Root holds live content and a nullable JSONB draft |
| Draft | Always-present Draft version | The authoring row itself | The JSON payload |
| Publish | Promote draft, then clone the next draft | Clone the authoring row into a new copy (`Id = 0`), advance the pointer | Apply JSON to the live columns, snapshot history separately |
| Strength | History, diff, restore, FK-rich drafts | One table, simple reads with a status filter | Cheap for small, wholesale-loaded drafts |
| Cost | Two tables and a circular FK | Every root query must exclude copies; slug/unique indexes need filters | Draft cannot be queried or FK-checked |

## 2. Core invariants

### 2.1 Separate identity from versioned content
Root/authoring data that applies for the whole lifetime (owner, slug, visibility, lifecycle, pointers) lives in one place. Versioned content (title, questions, settings) is cloned. Never sync metadata between two rows by hand.

### 2.2 Database-enforced uniqueness and checks
- Filtered unique index for at most one Draft per root (Archetype A) or at most one in-progress publish per root (tracking table).
- Unique indexes on user-facing keys (slug) filtered to exclude copies.
- `ck_` constraints that relax required columns for drafts, e.g. `status = 'Draft' OR category_id IS NOT NULL`, and tie copies to their origin, e.g. `status <> 'PublishedCopy' OR original_id IS NOT NULL`.

### 2.3 Save ordering around circular references
When the root and its version/copy reference each other, save the root first, then attach and save the referencing row in the same transaction. For Archetype A, save the promoted draft before inserting the next draft so the filtered Draft index is free.

### 2.4 Validate everything before publishing
Distinguish **incomplete** content (allowed while drafting, blocks publish) from **broken** references (an external dependency disappeared — keep the reference, flag it, never cascade-delete user configuration). Return all problems at once with a locator (item index or reference key, field, message) so the editor can show them together.

### 2.5 Stale-draft guard
Publish carries the draft version the author saw. Reject a mismatch with `409`, and recheck the same version inside the publishing transaction, including in background jobs.

### 2.6 Availability is independent of content
First publish makes the entity live. Later publishes keep paused/archived state. Reactivate restores the latest published version and never publishes the draft.

### 2.7 Copy-to-draft restore
Restore clones a historical version into the current draft (clear old draft children and save first if unique keys collide), marks unpublished changes and requires an explicit publish. Historical versions are never mutated.

### 2.8 Stable reference keys
Database IDs change with every clone. A `ReferenceKey` (UUID) copied across versions lets diffs, analytics and external mappings follow an item between versions.

### 2.9 Runtime pinning
Every execution (session, result, run) stores the published version it started with and reads only that version, so later publishes never change live play or historical grading.

## 3. Asynchronous publish with tracking

When cloning can be heavy:

1. Validate synchronously and return errors immediately.
2. Insert a tracking row (`InProgress`, expected version, requester, realtime connection) in the same transaction that enqueues the job.
3. Run small publishes inline and return the final state; enqueue large ones and return `202` with the tracking ID.
4. The job performs the publish in one transaction and marks the tracking `Succeeded`, or records `Failed` with a message in a separate write so it never stays `InProgress`. Disable automatic retries; the user republishes.
5. After commit, push the outcome to the requester's connection; expose a status endpoint for clients that miss it.

## 4. Anti-patterns

1. Mutating a published version in place.
2. Reactivating by publishing the draft.
3. Inserting a clone before saving the row its unique index or FK depends on.
4. Silently cascade-deleting configuration when a dependency disappears.
5. Publishing over a stale draft version.
6. Pushing realtime notices or enqueuing jobs before the transaction commits.
7. Leaving root queries unscoped in same-table designs, so copies leak into lists, slugs or counts.
