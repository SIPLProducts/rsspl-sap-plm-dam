# SAP-reference Notification screen redesign

## Goal
Redesign the Notification Create and Change screens using `notification_screens_1.docx` as the layout and grouping reference, while preserving existing APIs, payloads, validations, field identities, and behavior.

## Layout and visual design
- Replace the long sequence of form cards with a compact, professional SAP-inspired workspace: white and soft-gray surfaces, restrained blue accents, clear section headings, aligned labels, and readable tables using the existing design system.
- Keep notification identity, type, description, SAP-returned status, and linked order visible above the tabs. Never show a fabricated notification number or status.
- Provide the reference tabs in order: **Notification**, **Malfunction Effect**, **Malfunction data**, **Location data**, **Dates**, **Items**, **Tasks**, and **Activities**.
- Keep the existing list page, filters, charts, dynamic display columns, array-view popups, sidebar, and navigation unchanged. Do not introduce a separate initial-screen step that changes the current Create workflow.

## Field grouping
- **Notification:** Reference Object, Responsibilities, Start/End Dates, and Subject sections. Preserve Functional Location, Equipment, plants, Work Centre, Planner Group, reporter, priority, description, notes, and the existing attachment area.
- **Malfunction Effect:** affected Functional Location/Equipment, effect, and system availability/condition before and after malfunction and after tasks.
- **Malfunction data:** start and end date/time, the existing Breakdown checkbox, and breakdown duration/unit.
- **Location data:** group available location, plant, and administrative fields from the existing configured/live data.
- **Dates:** organize notification date/time and required start/end date/time. Where a field also appears in another tab, use the same underlying value rather than an independent copy.
- **Items:** retain the Object Part and Damage grid, with an Items/Causes subview matching the reference. Keep Causes accessible without imposing new item relationships or changing how rows are saved.
- **Tasks / Activities:** retain dynamic columns and live F4 selectors; group status, responsibility, scheduling, and audit fields where the existing response or configuration supplies them.
- Add reference fields such as Assembly, Department Responsible, User Responsible, Revision, Defect Type, availability/condition fields, and audit details using verified existing SAP/configuration bindings only. Preserve existing field names and technical keys; improve grouping without renaming them.
- Fields without a verified existing save binding remain blank/read-only, or display a returned API value read-only. Do not invent SAP keys, add request parameters, accept edits that cannot be saved, or copy sample values from the document. Surface these limitations in the delivery summary.
- Keep every existing dynamic field accessible, including fields not illustrated in the reference, in an appropriate section or an Additional API Fields section.

## Action toolbar
- Preserve working **Save**, **Cancel**, **Scan QR**, row add/delete, and lookup Retry controls with their current handlers.
- Add visible **Release** and **Complete** buttons, disabled as agreed because no corresponding handlers exist in the current Notification screen.
- Include reference status actions such as Put in process, Postpone, In process again, Issue permit, Reject permit, and Deletion Flag in a compact actions menu. Keep unsupported actions disabled, with an accessible explanation that the SAP action is not connected.
- Do not simulate status changes, treat Save as Release/Complete, add status API calls, or show false success messages.

## Functionality protection
- Preserve all five live F4 flows: Object Part, Damage, Cause, Task, and Activity, including dependent codes, populated text, saved unmatched values, loading/error/retry states, and outdated-response protection.
- Preserve Enter-triggered Equipment/Functional Location fetch, QR autofill, live edit hydration, add/delete behavior, and existing permissions.
- Switching tabs must retain entered values, selections, and rows. Existing validation errors must remain visible and identify the relevant tab without changing validation rules.
- Keep configured Create/Change templates, casing, hidden fields, row metadata, blank-preservation behavior, date/time formatting, middleware/CSRF handling, and strict creation-success checks unchanged.
- Make no database, middleware, API Settings, or backend changes.

## Technical details
- Keep data state, hydration, save handlers, and payload builders authoritative; reorganize presentation into small tab/section components without creating a second form model.
- Use existing shadcn tabs, buttons, menus, inputs, tables, tooltips, and semantic color tokens. Scope any styling changes to the Notification form.
- Retain dynamic configuration/response-driven field rendering and row keys. Resolve aliases only through verified existing mappings, not guessed SAP contracts.

## Verification
- Compare the Create and Change layouts with the supplied reference and verify every tab, section, existing field, and action remains accessible.
- Check narrow and desktop layouts for readable labels, non-overlapping controls, and usable horizontal table/tab scrolling.
- Verify values persist across tabs; all F4 selections, technical-object fetch, QR, row add/delete, validation, Save, and Cancel behave as before.
- Compare outgoing Create and Change bodies for identical input before and after the redesign, including hidden fields and array metadata.
- Run Notification regression tests and check preview errors. Use supplied-response checks when private SAP connectivity is unavailable and clearly distinguish them from live SAP verification.