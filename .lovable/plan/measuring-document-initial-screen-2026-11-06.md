# Measuring Document: Initial Screen

Add an SAP-style initial screen (like IK11) as step 1 of Create Measuring Document. The detail form you already have becomes step 2.

## Step 1 – Initial screen
- Title: "Create Measurement Document: Initial screen"
- **Measuring point** (required), with a lookup icon inside the box
- **Default values** card:
  - MeasTime: date (DD.MM.YYYY) / time (HH:MM:SS), filled with the current date and time
  - Read by: filled with the signed-in user's name, can be changed
- **Continue** button (Enter also works) and **Cancel** button
- Shows an error if Measuring point is empty

## Step 2 – Existing detail screen
- Opens with Measuring point, date, time and Read by already filled from step 1
- A **Back** button returns to step 1 with the values kept
- Layout, Save and Cancel stay as they are now

## Not changed
- No SAP connection is added; this screen is still sample-only, like today
- No other screens are touched

## Technical details
- Only `src/pages/CreateMeasuringDocument.tsx` changes: a local `step` state, an initial-values object passed into the existing form, and compact styling that matches the current page.
