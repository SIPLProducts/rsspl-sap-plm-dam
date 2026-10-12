# Remove Notification additional fields and attachment area

## Scope
- Remove the **Additional API Fields** section shown in the screenshot, including ACTION, Sort Number for Item, Notification Item Short Text, Code Group – Object Parts, Part of Object, Code Group – Problem, Problem or Damage Code, Status Code, Status Text, Order Number, Message Text, Message Number, and STATUS controls displayed there.
- Remove the **File Attachment** area from the Notification form.
- Apply consistently to Create and Edit, which use the shared Notification workspace.
- Keep Description (QMTXT), Long Text, Additional Notes, all other sections, tabs, toolbar controls, and existing layout styling unchanged. Remaining content flows naturally without empty section headings or attachment gaps.

## Technical approach
- The shared workspace currently renders Additional API Fields from dynamically grouped header controls and displays the attachment area within Subject.
- Remove only those presentation slots. Keep configured header values, loading, change tracking, validation, and Create/Change request construction intact; hiding a field must not delete its underlying request value.
- Preserve equivalent fields and selectors in Items, Causes, Tasks, Activities, and other tabs. Do not change the Order/status summary or API Settings.
- Do not modify endpoints, middleware, CSRF, action popups, success verification, save safeguards, or retry behavior.

## Verification
- Update focused tests to confirm the additional section and attachment area are absent while Description, Long Text, Additional Notes, and tab controls remain.
- Run existing Notification regression tests.
- Visually check Create and Edit and run controlled Create/Change submissions to verify hidden configured values remain in requests and saved visible values read back correctly, without live SAP writes.