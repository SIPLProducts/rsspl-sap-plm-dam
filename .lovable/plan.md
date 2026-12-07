# Fix the date picker being cut off

## What I found
I opened the date picker in the app at your screen size (889 x 529). When the date box is near the bottom of the screen, there isn't room below it. The calendar flips upward, but there isn't room above it either, so the month and days end up off the top of the screen and only the "Today" button stays visible. That matches your screenshot. On a taller screen the calendar shows correctly.

I also saw a small display glitch: a gold square sits half behind the selected day and covers the day next to it.

## Fix
- The date picker always stays inside the visible screen. When space is short, it fits the available height and scrolls inside, so the month header, the arrows, the days and "Today" can all be reached.
- The selected day and today's date get one clean highlight with no stray square.
- The date format (DD.MM.YYYY), typing, "Today", month navigation, selection and what is sent to SAP stay the same.

## Technical details
- `src/components/shared/SapDateTimeInputs.tsx` (the date picker shared by Notification, Work Order and other screens): on the date `PopoverContent`, add `collisionPadding={8}` and `max-h-[var(--radix-popover-content-available-height)] overflow-y-auto`. Do the same for the time picker so it can't be clipped either.
- `src/components/ui/calendar.tsx`: keep the cell background from leaking outside the day button (the cell is `[&:has([aria-selected])]:bg-accent`), so the today/selected styling stays inside its own day.
- Check with Playwright at 889x529, with the date box near the bottom and near the top: the whole calendar is reachable, the month arrows work, and picking a day fills DD.MM.YYYY.
