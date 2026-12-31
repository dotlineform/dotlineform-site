# dotlineform-site

## Working here

- Run Site commands from the repository root. Invoke Python scripts explicitly with `$HOME/miniconda3/bin/python3` locally. Do not use Python entrypoint shebangs. In documentation prefer portable project commands.
- Confirm edits unless trivial or explicitly requested. For non-trivial code changes, summarise the scope and obtain agreement before editing. Preserve unrelated changes. Commit, amend, push or perform destructive Git operations only as explicitly authorised.
- When choosing or resuming a task, check [Working](documentation/_working/README.md). Use the [Development Workflow](documentation/development/Development_Workflow.md) for planning and closeout. Keep plans in `documentation/_working/`. For long work, hand off decisions, changed files, commands, next steps and risks.
- Use the [Development Checklist](documentation/development/Development_Checklist.md) for implementation, ownership, sanitisation and write safety. Its [domain references](documentation/development/Development_Checklist.md#domain-owners) cover individual operations. Keep durable Site rules there.
- Studio and Docs Viewer are single-user local apps. Modal workflows run one at a time. Before implementation, identify which decisions the browser can make with loaded state and which filesystem, processing, generation or transfer operations need the server.
- Reuse loaded state and completed work. Validate domain data at authoring or import and enforce authority, confinement and transfer checks at their boundaries. Raise changes to the operating model before implementation.
- Compatibility aliases require prior justification and removal criteria. Report compatibility layers encountered during feature work and fix non-trivial ones promptly within the agreed scope.

## Checks and release

- Follow [Verification](documentation/development/Verification.md). Run small isolated checks, including temporary browser and service checks, without separate approval. Ask before disproportionate investigation or changes to [persistent tests and tooling](documentation/development/Test_Contract_Discipline.md). Leave visual and tactile acceptance to the user unless requested.
- For material code or configuration changes, perform the [Redundancy And Defensive Behavior Review](documentation/development/Development_Checklist.md#redundancy-and-defensive-behavior-review) after checks. Review reused helpers, remove unnecessary work and record findings, justified safeguards and remaining limits.
- GitHub Pages serves the tracked `site/` snapshot without a deploy-time build. Local apps use canonical `docs-viewer/` files. For files in the [projection inventory](site-tools/config/site-code-update.json), edit the canonical source, run `bin/site-code-update`, inspect the exact `site/` delta, then run `bin/site-code-update --check` and `bin/site-validate`. Update the inventory explicitly for additions, removals or changes in public status.
- Use `bin/site-preview` for the public snapshot and `bin/local-studio` for Studio. [Local runners](documentation/reference/Local_Runners.md) and [site settings](site-tools/config/site-tools.json) cover launch and validation details.

## Documentation and Docs Viewer content

- Read repository documentation before editing it with `apply_patch`. Preserve existing `doc_id` and `title`, repair links when moving files and use concise filenames with underscores. Repository documentation needs no Docs service, generation or Search rebuild.
- Keep each Markdown paragraph or list item on one source line, including external documents. Use the [documentation layout](documentation/development/Development_Workflow.md#documentation-boundary) for current behaviour, design rationale and completed work. Keep implementation guidance under `documentation/development/`.
- Resolve external documents through the [workspace and collection configuration](docs-viewer/config/workspace/docs-workspace.json). Under `$DOTLINEFORM_DOCS_BASE_DIR`, edit Markdown in `working/source/` with `apply_patch` when writable. `working/generated/` is replaceable output and `preview/` receives prepared publication files. Never create a fallback workspace.
- Follow [external edit and date rules](documentation/reference/Source_Organisation.md#explicit-external-edit-and-media-rebuilds). After a direct edit to Working source, supply the changed IDs below and add `--collection <child-id>` for a named collection. Inspect the selected output. Manage Source Save already awaits its own generation.

```sh
$HOME/miniconda3/bin/python3 docs-viewer/build/build_docs.py --stage working --write --only-doc-ids "<comma-separated-doc-ids>" --skip-media-builds
```

- Use [Builder](documentation/reference/Builder.md#commands) for intentional complete builds, missing targeted prerequisites, shared renderer changes and media maintenance. Keep `--only-doc-ids` for targeted edits and `--skip-media-builds` for document-only work. Inspect output without repeating successful builds solely for comparison.
- Ordinary edits preserve Search and Recent. Only refresh them when requested or when they are the task. Manage offers **Refresh Search and Recent**. Full Working Build includes both.
- Generation owns eligibility and queues completed effects. [Publish](documentation/guide/Publish_And_Deploy.md) applies queued changes, verifies selected transfers and clears successful units. Preserve completed effects on failure. Fix the source or destination and rerun the owning operation.
- A user-initiated Publish also authorises the [scoped Git backups](documentation/reference/Builder.md#preview-and-deployment-boundary) after successful publication, even with empty queues. These commit and push private Docs data and scoped Site content. Report each backup failure separately. Site code commits and **Deploy Public** require separate explicit authorisation.

## Environment and related projects

- [Local setup](documentation/reference/Local_Setup.md) uses ignored `.env.local`. `DOTLINEFORM_DOCS_BASE_DIR` and `DOTLINEFORM_PROJECTS_BASE_DIR` identify separate existing Docs and project/media roots. `MAKE_SRCSET_JOBS` is optional. Keep credentials and machine-specific paths out of tracked files.
- In Codex Cloud and Codespaces use the same workflow, platform secrets and portable commands. Check [Python and dependencies](documentation/development/Runtime_Dependencies.md) before reporting environment failures. Start generators in dry-run mode unless a write was requested.
- Read [app/AGENTS.md](app/AGENTS.md) before changing the native Mac/iPad app or its services. Signing, device installation, paid cloud activation and deployment each need explicit authorisation.
- [dotlineform-processing](https://github.com/dotlineform/dotlineform-processing) owns sketches, renders and exports. Read its `AGENTS.md` before changing that repo and run its commands there. Website integration needs an explicit cross-project change. Any Docs Viewer collection needs its own configuration.
