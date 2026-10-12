# Remove four Notification fields

## Scope
- Hide **Assembly**, **Department Responsible**, **User Responsible**, and **Defect Type** from the shared Create/Edit Notification screen.
- Keep Description (QMTXT), Long Text, Notification Date, toolbar controls, and every other field unchanged.
- Preserve the existing section headings, grid styling, spacing, and tab structure; remaining fields use the existing grid naturally without empty placeholder controls.

## Technical approach
- The shared Notification workspace currently renders these four fields as blank read-only placeholders when no matching configured field exists.
- Remove those four placeholders and suppress matching configured header fields from presentation only, using normalized field keys/labels with narrowly scoped matching. Do not hide unrelated responsibility, defect-code, or item fields.
- Retain underlying configured values, hydration, form state, request templates, Create/Change overlays, and existing validation behavior. No API settings, endpoints, payloads, action handlers, or SAP safeguards change.
- Apply the removal consistently to Create and Edit through the shared workspace, not to other screens.

## Verification
- Update focused workspace tests to confirm all four fields stay hidden both without mappings and with matching configured fields.
- Confirm Description, Long Text, Notification Date, other responsibilities, and toolbar controls remain available.
- Check Create and Edit visually for clean alignment and run the relevant regression tests, including controlled submission checks confirming configured hidden values are preserved without live SAP writes.