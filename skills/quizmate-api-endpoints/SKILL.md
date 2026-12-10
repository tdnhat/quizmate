---
name: quizmate-api-endpoints
description: Design, name, review, and migrate QuizMate HTTP endpoints. Use when adding controller routes, choosing methods or status codes, or moving consumers to a replacement URL.
---

# QuizMate API endpoints

Read [HTTP endpoint conventions](../../docs/architecture/api-endpoints.md). Use this skill for the HTTP contract and the [backend change skill](../quizmate-backend-change/SKILL.md) for changes to the underlying use case.

1. Find the controller that owns the resource. Search its controller prefix and action templates, including other controllers sharing the prefix. Look up the affected React API modules and integration cases using the URL and API method names.
2. Choose the method and path from the resource and operation. Record binding sources, auth and resource scope, success status and payload, and any errors or realtime side effects consumers depend on.
3. Implement the route on the owning controller. Retain the old method and path on the same action when both routes use the same inputs, behavior and response. For changed semantics, define a separate contract and reuse the use case where applicable.
4. Update in-repo consumers and relevant integration cases. Record both method/path pairs and the removal condition in the migration table. Check route collisions, binding and auth. If an action with multiple routes is a `Location` target, name the preferred route and use `CreatedAtRoute` or `AcceptedAtRoute` to select it explicitly. Follow repository rules for builds and tests.
