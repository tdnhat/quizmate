# Shared contracts and decisions

[Knowledge base](../README.md) · [Backend](../backend/digest.md) · [Frontend](../frontend/digest.md)

- For an HTTP change, look up the route in the [catalog](api/catalog.json). Use its operation ID to compare [DTOs](api/dtos.json) with [client usage](../frontend/api/usage.json). Maintain [operation notes](api/overlay.json) and record contract changes in the [change log](api/changes.md).
- For autosave or publication, follow the [draft and publication flow](patterns/draft-publish.md) from [Studio](../frontend/areas/studio.md) to [quiz persistence and visibility](../backend/areas/quizzes.md).
- For rationale, consult the [decision index](architecture/decisions.md). Keep implementation details in the owning layer.

The [generated index](index/kb-index.json) covers all three scopes. Regenerate it with the [KB maintenance commands](../README.md#maintenance).
