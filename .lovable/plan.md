# Requisition Letter item lookups + Measuring Documents list from SAP

## 1. Requisition Letter Create (RGP and NRGP) — material rows
- **Equipment Number becomes an F4 lookup.** A search button next to each row's Equipment Number box opens a searchable list of equipment numbers and names from SAP. Picking one fills the box. You can still type into the box.
- **Material Type becomes a fixed dropdown** with three choices: Defective, Repaired, New. SAP still receives DEFECTIVE / REPAIRED / NEW in upper case, which is what it gets today.
- The request sent to SAP, validations, Add Row, Back and Print are unchanged. Gate Pass screens are not touched.

## 2. Measuring Documents list — live SAP data
- Remove the sample documents. The list now shows only rows returned by the "Measuring Document List" API.
- Add SAP search boxes above the list: Measuring Point from/to, Equipment from/to, Date from/to, Time from/to, Measuring Document from/to, Catalog Type, Code Group and Valuation Code, plus a **Search** button. They fill the matching `list` request fields.
- The table shows: Measuring Document, Measuring Point (PSORT), Point Description, Equipment, Date, Time, Reading (counter reading, or else the measurement reading, plus the unit), Difference, Annual Estimate, Created By, Created On / Time, and Cancelled.
- The existing search box, filters (Characteristic becomes Unit, Equipment, Point) and the Total/summary cards keep working, but now on SAP rows. Clear messages appear while loading, when nothing is found and when SAP fails.
- Create Document and Display Document buttons are unchanged.

## Technical details
- Equipment F4 reuses `fetchFunctionalLocationF4Options('equnr')` (active GET `*/f4_help/f4help`; `equnr` list, codes trimmed) through the existing `OptionF4Input` with `allowCustom`, in `RgpCreateScreen.tsx` and `NrgpCreateScreen.tsx`. Material Type uses a shadcn Select whose values are DEFECTIVE/REPAIRED/NEW and whose labels are Defective/Repaired/New; `buildRgpCreatePayload` is unchanged.
- New `src/lib/sapMeasuringDocumentList.ts`: the API is identified as an active GET to `*/mes_document/doc` whose body template has a `list` object (by template shape, not name). It overlays the screen filters onto the template's `list` keys (case-insensitive) and sends the body via `callSapViaProxy` without fetching a CSRF token. Reply rows are taken from an array or a known envelope and fields are trimmed (e.g. PYEAC). `isDisplayAddress` in `sapMeasuringDocumentDisplay.ts` also excludes `list` templates.
- `MeasuringDocuments.tsx` drops `mockMeasuringDocuments` and derives its filter options from live rows.
- Tests: the body builder (every `list` key mapped, and the template sample "37" is replaced by the screen value, blank included), reply row normalisation on the supplied sample, and config identification against the Display, Point Fetch and Equipment Points configs. Plus one test for the Material Type values.
