# Setup Guide

## Installation

```bash
npm install -g tokenomics
```

Requires Node.js 18 or later.

## Initial Configuration

Run the interactive setup:

```bash
tokenomics config
```

This creates a config file at `~/.tokenomics/config.yaml` with sensible defaults.

## Tool Configuration

### Claude Code

Enabled by default. Reads session logs from `~/.claude/`.

```bash
# Override the log path if needed
tokenomics config set tools.claude_code.log_path /custom/path
```

### Cursor

Cursor's local data format is not yet publicly documented. The collector is stubbed and will be implemented once the format is reverse-engineered.

```bash
tokenomics config set tools.cursor.enabled true
tokenomics config set cursor.path ~/Library/Application\ Support/Cursor/
```

### Anthropic API (direct)

Poll your Anthropic usage endpoint with an API key:

```bash
tokenomics config set tools.anthropic_api.enabled true
tokenomics config set anthropic.key sk-ant-your-key-here
```

### OpenAI API (direct)

Poll your OpenAI usage endpoint with an API key:

```bash
tokenomics config set tools.openai_api.enabled true
tokenomics config set openai.key sk-your-key-here
```

## Budget Alerts

Set spending thresholds to get notified before you overspend:

```bash
tokenomics budget set --daily 25
tokenomics budget set --weekly 100
tokenomics budget set --monthly 500
```

Alert channels:

```bash
# Terminal alerts are on by default
tokenomics config set alerts.terminal true

# OS-level notifications
tokenomics config set alerts.system_notification true

# Slack webhook
tokenomics config set alerts.slack https://hooks.slack.com/services/...
```

The default alert threshold is 80% of budget. Change it:

```bash
tokenomics config set alerts.threshold 0.9
```

## Privacy Settings

By default, tokenomics never stores prompt content. You can opt in:

```bash
# Store first 100 chars of each prompt
tokenomics config set privacy.store_prompt_preview true

# Auto-delete detailed data after N days (default: 90)
tokenomics config set privacy.anonymize_after_days 60
```

## Dashboard

Launch the web dashboard:

```bash
tokenomics dashboard
```

Opens at `http://localhost:3847` by default.

```bash
# Custom port
tokenomics dashboard --port 8080

# Disable auto-open
tokenomics config set dashboard.auto_open false
```

## Verifying Setup

```bash
# Check which tools are detected
tokenomics track

# View current config
tokenomics config

# Quick status check
tokenomics status
```
