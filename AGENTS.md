# Project Rules & Constraints
- **Tech Stack:** Node.js + JavaScript + Express + MongoDB | Frontend: React + Tailwind CSS
- **Testing:** Write all backend test cases using Jest (with Supertest for API endpoints) against a real MongoDB test database. Do not use database mocks or in-memory substitutes.
- **Strict TDD Workflow:** Never write implementation code before writing a failing Jest test first. 
- **Scope Control:** Only build the exact endpoint, rule, or component requested in the current prompt. Do not create extra files, placeholder features, or unrequested abstractions.
- **Database:** Always persist data in MongoDB; never use in-memory arrays or stores.
## Commit Playbook & Batching Rule
- Do not pause between individual test files when generating a batch of failing tests for the requested scope.
- Write the failing Jest + Supertest tests first, save an ordered commit sequence to a local playbook file (such as `commit-plan.md`, ignored in Git) with exact `git add` paths and `git commit` messages (including two blank lines and the `Co-authored-by:` trailer), and then stop so I can run `npm test` (confirm RED) and commit in order.
- Only write implementation code after I confirm the test commits are done and ask you to implement.