# Contributing to tokenomics

Thanks for your interest in contributing! This guide will help you get started.

## Development Setup

1. **Fork and clone** the repository:

```bash
git clone https://github.com/YOUR_USERNAME/tokenomics.git
cd tokenomics
```

2. **Install dependencies:**

```bash
npm install
```

3. **Create a branch:**

```bash
git checkout -b feat/your-feature-name
```

4. **Make your changes**, then verify:

```bash
npm run lint    # Type check
npm run build   # Build
npm test        # Run tests
```

5. **Commit using conventional commits:**

```bash
git commit -m "feat: add windsurf collector"
git commit -m "fix: correct haiku pricing"
git commit -m "docs: update config examples"
```

Prefixes: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `perf`, `pricing`.

6. **Push and open a PR:**

```bash
git push origin feat/your-feature-name
```

Then open a Pull Request against `main`.

## Writing a New Collector

Collectors live in `src/collectors/`. To add support for a new AI tool:

1. Create `src/collectors/your-tool.ts`
2. Extend `BaseCollector` from `src/collectors/base.ts`
3. Implement all required methods:
   - `detect()` -- Check if the tool is installed/active
   - `collect()` -- AsyncGenerator that yields `UsageEvent` objects
   - `getRateLimitStatus()` -- Return current rate limit info or null
   - `stop()` -- Clean up watchers/listeners
4. Register your collector in `src/collectors/index.ts`
5. Add tests in `tests/collectors/your-tool.test.ts`
6. Update the README supported tools table

## Updating Pricing

Model prices live in `src/pricing/models.ts`. When prices change:

1. Update the relevant entry in the `PRICING` record
2. Set the `updated` field to the current date
3. If a new model is released, add a new entry
4. Run tests to make sure cost calculations still pass

## Privacy Principles

All contributions must follow these rules:

- **No telemetry.** Never add analytics, tracking, or phone-home behavior.
- **No remote data storage.** All data stays on the user's machine.
- **Opt-in only.** Any new data collection must be explicitly opt-in.
- **No prompt logging by default.** Never store prompt content unless the user has opted in via config.
- **Secure key handling.** API keys must never be logged, included in error messages, or stored in plaintext outside the config file.

## Issue Labels

| Label | Description |
|-------|-------------|
| `bug` | Something isn't working |
| `enhancement` | New feature or improvement |
| `collector` | Related to a specific tool collector |
| `pricing` | Model pricing updates |
| `dashboard` | Web dashboard changes |
| `docs` | Documentation improvements |
| `good first issue` | Good for newcomers |

## Questions?

Open a [Discussion](https://github.com/rogueagi/tokenomics/discussions) for questions, ideas, or general conversation.
