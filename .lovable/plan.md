# Remove Selected Equipment, Functional Location, and Work Centre Fields

## Equipment
Remove these fields from every visible Equipment view, including Create/Edit and matching list columns:
- Sort Field
- Business Area
- Asset
- Warranty Start Date
- Warranty End Date
- Location

Keep their existing values internally so configured Create values and values loaded from SAP during Edit remain preserved in requests. Remove warranty-only presentation that depends on the two hidden dates, without changing unrelated Equipment filters, charts, QR behavior, or navigation.

## Functional Location
Remove these fields from every visible Functional Location view, including Create/Edit, list columns, filters, charts, and the location section:
- Acquisition Value
- Year of Construction
- ABC Indicator
- Sort Field
- Technical Object Type
- Geo Location, including latitude, longitude, altitude, location detection, map preview, and its card

Continue retaining the complete live SAP response internally. Exclude the matching field keys from visible dynamic columns and reporting only, while preserving configured Create/Change payload keys and live values silently. Keep Enter-to-fetch, Equipment rows, remaining selectors, navigation, and SAP calls unchanged.

## Work Centre
Remove these fields from every visible Work Centre view, including Create/Edit and expanded capacity details:
- Activity Type
- Formula for Duration
- Factory Calendar
- Available Capacity Version
- Formula for Capacity 1
- Formula for Capacity 2
- Formula for Capacity 3

Keep the corresponding configured fields and values in Create/Change payloads. Exclude their keys from visible dynamic capacity columns without changing Work Center manual entry, Plant/Cost Center selectors, display loading, editing, or SAP response handling.

## Preservation rules
- Do not delete or rename API Settings mappings or configured payload-template keys.
- Hidden fields already present in an SAP record remain unchanged when editing.
- Hidden fields configured for creation continue to pass through unchanged rather than being replaced by blank screen values.
- No other fields, APIs, layouts, filters, charts, or workflows change.

## Validation
- Add focused checks for the hidden-key lists and payload preservation.
- Verify all listed labels and controls are absent across Create, Edit, list, and expanded-detail views.
- Verify remaining fields still render and accept input normally.
- Verify Equipment, Functional Location, and Work Centre Create/Change payloads retain hidden configured or SAP-loaded values.
- Run the related tests, type checks, preview build, and browser checks for all three modules.

## Technical details
Use small module-specific visibility filters for dynamic tables and remove only the listed form controls. Retain hidden values in internal state or configured templates so presentation changes do not alter SAP contracts.
