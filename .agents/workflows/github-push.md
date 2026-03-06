---
description: rules for pushing code to GitHub
---

## GitHub Push Rules

**ALWAYS follow these steps before pushing:**

1. Make code changes and commit locally:
   ```
   git add <files>
   git commit -m "..."
   ```

2. **STOP. Do NOT run `git push` automatically.**

3. Ask the user:
   > "I've committed the changes locally. Ready to push to GitHub — shall I?"

4. Only run `git push` after the user explicitly says yes/confirms.

> This rule applies to every single push, no exceptions, even for small fixes.
