---
name: project-local-brain
description: >-
  Enforce strictly project-local .agents/brain/ storage and zero global
  ~/.gemini/antigravity/brain/ or stray screenshot persistence in this project.
---

# Project-Local Brain Storage (`self/growly`)

1. Store **all** session brain files, plans, reports, logs, and temporary scratch files strictly inside `./.agents/brain/<YYYY-MM-DD_HH-mm>_<Thread-Name>/`.
2. **Never** write artifacts, plans, scratch files, or screenshots to `~/.gemini/antigravity/brain/` (always omit `ArtifactMetadata` on `write_file`).
3. **Zero Persistent Screenshots**: Keep zero stray images on disk; clean up temporary captures immediately after inspection.
