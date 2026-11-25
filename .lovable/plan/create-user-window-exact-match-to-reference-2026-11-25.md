# Create User window – exact match to reference

Fine-tune the existing 4-step Create User window so it looks and behaves like the reference. The steps, checks and saving stay the same.

## Window
- Wide window (about 1150px on desktop, full width on phones), with rounded corners, the close (X) at the top right, and a dimmed page behind it
- Title "Create User" (large, bold) and the grey description text underneath, two lines on desktop
- Window scrolls inside when the screen is short

## Step bar
- Four equal boxes in one row (two by two on phones): a numbered circle and the step name
- Current step: grey-tinted box with a dark border and bold text
- Finished steps: the number is replaced by a check mark and you can click back to them
- Later steps can't be opened until the current step's checks pass

## Fields (step 1, exactly as in the reference)
- Two columns: Application User ID | Display Name, First Name | Last Name, Contact Email * | Contact Number
- Grey labels above, tall boxes (about 52px) with larger text, grey helper text below
- Display Name is a greyed read-only box that fills itself from First + Last name
- Error messages replace the helper text in red, and the box border turns red

## Dropdowns (step 2)
- "SAP plant roles" heading with an outlined "+ Add role" button on the right, and a thin divider line above
- **Plants N**: searchable dropdown with an up/down arrow icon. Type to filter by code or name; it lists the existing plant list
- **Role N**: dropdown with a down arrow, listing roles created in Roles & Permissions. If none exist, it says "Create a role first"
- Grey bin icon to remove a row; at least one row stays

## Step 3 and Review
- Acting SAP User ID shown greyed in monospace; Password and Confirm Password boxes in the same tall style; grey note at the bottom
- Review: bordered card with two columns of grey labels and values (IDs and plants in monospace), e.g. "3006: admin"

## Buttons and popups
- Footer: outlined "Cancel" on the left; outlined "Back" and dark filled "Next" / "Create user" on the right, all the same tall size
- Cancel or X with data typed asks "Discard this user?" in an in-app confirmation popup (Yes, discard / No)
- After Create user, a result popup shows the message (currently: saved on this screen as Inactive, SAP not connected yet)

## Technical details
- Edit only `src/components/user-management/CreateUserWizard.tsx` (plus a small searchable plant picker built from shadcn Popover + Command in the same folder). The button uses a darker shade of the primary colour, defined as a design token in `index.css` / `tailwind.config.ts`
- Discard confirmation uses the existing AlertDialog component
- Validators, payload builder, service layer and tests remain unchanged; check the layout in the preview at desktop and phone widths
