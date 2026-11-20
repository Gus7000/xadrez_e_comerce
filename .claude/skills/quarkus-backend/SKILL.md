---
name: quarkus-backend
description: Use whenever implementing, changing, or reviewing Java/Quarkus backend behavior, including REST endpoints, Resources, Services, Repositories, DTOs, validation, HTTP contracts, business rules, persistence, and transactions. Apply it even when the request describes a feature rather than naming these layers.
---

# Backend Quarkus

Orient backend changes in the Gambito Store toward the established architecture, documented domain, and secure API contracts. The normal flow is `Resource -> Service -> Repository -> Entity` (the project may call entities `model`). Keep domain logic in the Service, persistence in the Repository, and HTTP concerns in the Resource.

## Before changing code

1. Inspect the backend structure and the relevant Resource, Service, Repository, DTO, mapper, Entity/model, and tests. Check whether a similar feature or contract already exists; extend established patterns rather than duplicating them.
2. Read `backend/AGENTS.md` and `backend/CLAUDE.md` (or their current equivalents), then consult the backend `README.md`, `RFC7807.md`, and the relevant domain documentation, requirements, diagrams, and tests. Resolve paths from the repository root and read the documents that actually apply.
3. Separate what is approved from what is unresolved:
   - Treat explicit requirements and current documented rules as approved.
   - Treat consistent existing code/tests as evidence of established implementation patterns, not permission to invent or expand business behavior.
   - Record missing, contradictory, or pending decisions. Ask the user before implementing a behavior that depends on one.
4. State the requested scope and the files likely involved before making changes. Do not modify unrelated layers or features.

## Architecture and API contracts

- Preserve the `Resource -> Service -> Repository -> Entity` responsibility boundaries and the domain's package organization. Follow existing interface/implementation patterns.
- Use request and response DTOs at the API boundary, with the project's mapper conventions. **Never return a JPA Entity/model directly from an API endpoint**, including nested entities or entity collections.
- Keep HTTP status codes, paths, verbs, parameters, pagination, response shapes, and error formats consistent with approved documentation and existing contracts. In this project, consult `backend/README.md` for routes and pagination and `backend/RFC7807.md` for Problem Details behavior.
- Put input constraints on request DTOs with Bean Validation and enforce business invariants in the Service. Do not treat validation as a substitute for authorization or domain checks.
- Keep transactions at the appropriate service operation boundary and follow existing transaction conventions; do not add, broaden, or remove transactions without understanding their effect.
- Do not create endpoints, DTO fields, Entities, relationships, status codes, or business rules from assumptions. If the feature requires a new contract or domain concept that is not explicitly approved, stop and ask for approval.

## Business rules, entities, and migrations: approval gates

Do not change, add, remove, or reinterpret business rules without explicit user approval. Documented requirements outrank guesses based on naming or convenience.

Do not create or alter JPA Entities, database schema, Flyway migrations, or seed data without explicit approval for that change. If the requested feature appears to require one, explain the required decision and wait for approval before editing it. Never use a migration or schema change to silently work around a missing domain decision.

For this project, confirm domain-specific rules from current backend documentation before relying on them. Examples include what is sold, payment behavior, stock ownership, and route audiences; do not infer new exceptions to those rules.

## Authorization and tenant isolation

- Inspect the existing authentication mechanism, roles, route annotations, and the project's source of tenant identity before implementing or reviewing access.
- Enforce authorization at the Resource/API boundary and object-level access in the Service/Repository path where appropriate. Preserve role restrictions; do not remove or weaken them to make a request or test pass.
- For tenant-owned data, derive the tenant scope from the authenticated, trusted identity/context using the established project mechanism. Do not trust a tenant identifier supplied in a path, query, body, or header unless an approved policy explicitly permits it.
- Scope reads, updates, and deletes to the authorized tenant as well as the requested object. Verify that guessed or cross-tenant IDs cannot expose or mutate another tenant's data. Do not assume that authentication or a role check alone provides tenant isolation.
- If the codebase has no clear tenant model or trusted tenant-resolution mechanism, flag that as a pending security/domain decision and ask before inventing one.

## Tests and evidence

1. Add or update tests at the relevant layers, following the backend test conventions. Cover the requested contract, validation and error behavior, authorization, and tenant boundaries when applicable. Do not weaken existing assertions or security annotations to get a green test.
2. Run the narrowest relevant tests first, then the backend test suite (`cd backend && ./mvnw test`, or the equivalent from the backend directory) when feasible. Run any additional check required by the touched code.
3. Inspect the final diff and test results. Report the exact commands run, pass/fail outcome, and any environmental limitation or pre-existing failure. Distinguish evidence from assumptions; never claim an unrun test passed.
4. Summarize changed files and behavior, contract/domain decisions made from approved sources, authorization and tenant checks, tests run, and unresolved decisions. Do not claim a pending decision was resolved by implementation.
