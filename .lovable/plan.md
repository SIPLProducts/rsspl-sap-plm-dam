# Fix: "Operation Number is required" still appears although Operation No. shows 10

## Why it still happens
The Components table and the Save check get the Operation No. in two different ways:
- **The table** shows what you typed. If you typed nothing, it shows the value SAP returned for that component (here "10").
- **The Save check** only reads what you typed in that box. When the "10" came from SAP and was never retyped, the check sees an empty box and blocks Save.

Last time's fix looked in the wrong place for the SAP value, so the error stayed.

## Fix
- The Save check reads Operation No. through the same lookup the table uses: your typed value first, then the SAP value shown in the cell. What you see is what gets checked.
- The same value is written into the component's operation field in the request to SAP, which is what happens today when you type it.
- A component whose Operation No. cell is really empty still shows the error.

## Unchanged
Create screen, the other checks, the CREATE/CHANGE/DELETE line markers, the request layout and the SAP connection.

## Checks
- Add a test: on Change, a component showing an Operation No. that came from SAP passes the check, and a truly blank one is still blocked.
- Open order 210000000336 in Change in the browser with a simulated SAP reply, press Save, and confirm the error no longer appears and the request carries operation 0010.
