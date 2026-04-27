Plan:

1. Fix the Material Type field mapping
   - The SAP response you showed contains material type as `MATART`.
   - The app currently reads only `MTART` / `matart` for Material Type, so rows returned with `MATART` become blank in the screen.
   - Update the stock row normalization so `MATART` is also mapped into `MaterialType`.

2. Make Material Type lookup work like Plant and Storage Location
   - When the user enters only Material Type and clicks Display Stock, send:
     ```json
     { "werks": "", "lgort": "", "matnr": "", "matart": "entered value" }
     ```
   - Display only rows where Material Type matches the entered value.

3. Avoid double-filtering the Material Number input
   - The current Material Number search field is used both as SAP request `matnr` and as a local table search after results return.
   - Keep this behavior for material number, but ensure it does not accidentally hide valid Material Type results.

4. Improve validation and message text
   - Update the empty-search warning to mention Material Type also, not only Plant or Storage Location.
   - Update the initial empty table message to say the user can enter Plant, Storage Location, Material, or Material Type.

Technical details:

- Modify `src/lib/sapStockLookup.ts`:
  - Change Material Type normalization from:
    ```ts
    MaterialType: text(source.MaterialType, source.MTART, source.matart)
    ```
    to include SAP field `MATART`:
    ```ts
    MaterialType: text(source.MaterialType, source.MTART, source.MATART, source.matart)
    ```

- Modify `src/pages/InventoryPages.tsx`:
  - Keep request payload using `matart: requestMaterialType.trim()`.
  - Keep exact post-fetch matching, but make it safe for blank row fields:
    ```ts
    const matchesType = !requestPayload.matart || row.MaterialType?.toUpperCase() === requestPayload.matart.toUpperCase();
    ```
  - Update user-facing messages so Material Type is clearly supported.

Expected result:
- If you enter Plant `1710`, only `1710` plant data displays.
- If you enter Storage Location `171C`, only `171C` location data displays.
- If you enter Material Type, only that Material Type data displays, including SAP responses where the field name is `MATART`.