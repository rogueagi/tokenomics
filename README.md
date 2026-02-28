# tokenomics

**Know what your AI costs.**

[![CI](https://github.com/rogueagi/tokenomics/actions/workflows/ci.yml/badge.svg)](https://github.com/rogueagi/tokenomics/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/tokenomics.svg)](https://www.npmjs.com/package/tokenomics)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

---

<!-- Screenshot: terminal live tracker -->
![Terminal Tracker](docs/screenshots/terminal-tracker.png)

---

## The Problem

AI coding tools are incredible. But the pricing is opaque. You're paying per token across Claude Code, Cursor, Copilot, and raw API usage -- with no unified way to see what you're actually spending. Tokenomics gives you a single dashboard for all of it.

## Quick Start

```bash
npm i -g tokenomics

tokenomics config     # Set up your tools
tokenomics track      # Start tracking
```

## Features

### `tokenomics track`

Start real-time tracking of token usage across all configured tools.

```bash
tokenomics track                    # Start tracking all tools
tokenomics track --label "refactor" # Label this session
```

### `tokenomics status`

Show current session status at a glance.

```bash
tokenomics status
```

```
 tokenomics  Session: refactor (2h 14m)
+---------------------+--------+---------+
| Tool                | Tokens | Cost    |
+---------------------+--------+---------+
| Claude Code         | 142K   | $12.47  |
| Cursor              | 38K    | $1.92   |
| Anthropic API       | 891K   | $24.18  |
+---------------------+--------+---------+
| TOTAL               | 1.07M  | $38.57  |
+---------------------+--------+---------+
  Budget: $50/day  [=========>        ] 77%
```

### `tokenomics report`

Generate detailed cost reports with breakdowns by tool, model, or label.

```bash
tokenomics report                    # Last 7 days
tokenomics report --period 30d       # Last 30 days
tokenomics report --by model         # Group by model
tokenomics report --format csv       # Export as CSV
```

### `tokenomics budget`

Set spending limits and get alerts before you blow past them.

```bash
tokenomics budget set --daily 25     # $25/day limit
tokenomics budget set --monthly 500  # $500/month limit
tokenomics budget status             # Check budget status
```

### `tokenomics optimize`

Get actionable suggestions to reduce costs based on your actual usage patterns.

```bash
tokenomics optimize
```

```
 Optimization Suggestions:
  1. Switch claude-opus-4 to claude-sonnet-4 for boilerplate tasks
     Estimated savings: $8.40/day (67%)
  2. Enable prompt caching for repeated API calls
     Estimated savings: $3.20/day
  3. Batch short API calls to reduce per-request overhead
     Estimated savings: $1.10/day
```

### `tokenomics dashboard`

Launch a local web dashboard with charts and time-series data.

```bash
tokenomics dashboard                 # Opens http://localhost:3847
tokenomics dashboard --port 8080     # Custom port
```

<!-- Screenshot: web dashboard -->
![Web Dashboard](docs/screenshots/dashboard.png)

### `tokenomics config`

Interactive configuration setup.

```bash
tokenomics config                    # Interactive setup
tokenomics config set budgets.daily 25
```

## Supported Tools

| Tool | Status | Data Source |
|------|--------|------------|
| Claude Code | Supported | Local log files |
| Cursor | Supported | Local data files |
| GitHub Copilot | Planned | VS Code telemetry |
| Anthropic API | Supported | API usage endpoint |
| OpenAI API | Supported | API usage endpoint |

## Privacy

Tokenomics is built with privacy as a core principle:

- **All data stays local.** Everything is stored in a SQLite database on your machine at `~/.tokenomics/tokenomics.sqlite`.
- **No telemetry.** Zero analytics, zero phone-home, zero tracking.
- **No prompt storage.** By default, we never store your prompts or completions. You can opt in to storing short previews for session labeling.
- **Open source.** Every line of code is auditable.

## Configuration

Config lives at `~/.tokenomics/config.yaml`:

```yaml
tools:
  claude_code:
    enabled: true
    log_path: ~/.claude/
  cursor:
    enabled: false
    data_path: null
  anthropic_api:
    enabled: false
    api_key: null
  openai_api:
    enabled: false
    api_key: null

budgets:
  daily: 25
  weekly: null
  monthly: 500

alerts:
  terminal: true
  system_notification: true
  slack_webhook: null
  threshold: 0.8

privacy:
  store_prompts: false
  store_prompt_preview: false
  anonymize_after_days: 90

dashboard:
  port: 3847
  auto_open: true
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on how to contribute.

## License

MIT
