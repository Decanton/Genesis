#!/usr/bin/env bash
set -euo pipefail

TASK_ID="${1:-${TASK_ID:-}}"

if [ -z "$TASK_ID" ]; then
  echo "Usage: ./run_tests.sh task-001"
  exit 1
fi

export NODE_ENV=test
echo "🧪 Running tests for $TASK_ID..."

# Check if task file exists
if [ ! -f "tasks/${TASK_ID}/task_tests.js" ]; then
    echo "Error: Test file tasks/${TASK_ID}/task_tests.js not found."
    exit 1
fi

# Run only this task's tests
npx jest --runTestsByPath "tasks/${TASK_ID}/task_tests.js"
