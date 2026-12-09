# ADR 0001 — Layer the .NET 8 backend and dispatch use cases through CQRS

Date: 2026-12-09

Status: Accepted

## Context

QuizMate's controllers and SignalR hub previously coordinated repository calls and writes directly. The refactor needed an explicit place for authorization, grading, session transitions and transaction boundaries.

## Decision

Keep one .NET 8 API host and split responsibilities across Api, Application, Contracts, Domain and Infrastructure. REST controllers and the hub dispatch typed commands or queries. Feature services own use cases, Domain owns business state transitions, and Infrastructure implements persistence and external adapters. Contracts can reference Domain for EF-translatable `GetSelection()` expressions on response DTOs. Application owns query composition.

Use one unit of work per use case. Perform resource authorization inside the use case and publish SignalR notifications after persistence succeeds. Use the ASP.NET Core JSON defaults for REST and the built-in SignalR JSON protocol for DTO payloads. Inject image storage through `IImageStorage` so feature services can use Cloudinary or S3 through the same interface.

## Consequences

HTTP and SignalR callers share use-case rules. Contract changes need coordination with React. Architecture tests cover dependency direction and handler registration. Integration tests exercise requests against PostgreSQL.
