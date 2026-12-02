# Fix the "Notification Release" API card

## What is wrong
This is not a code problem. The saved **Notification Release** card in API Settings holds the wrong request body. Since 8 Oct 2026 its body has been:

```text
{ "ACTION": "RESET_DELETE_FLAG", "QMNUM": "110000000372" }
```

That is the body of the **Reset deletion Flag for Notification** card, so it looks like it was pasted into the Release card by mistake. Both cards show the same body today, so clicking Release would actually send a Reset Deletion Flag request to SAP. The red warning is a safety check that catches this mismatch. It is new, which is why you never saw it before, even though the wrong body was already saved.

## Fix
Change only the Notification Release card's body to the Release action:

```text
{ "ACTION": "PUT_IN_PROCESS", "QMNUM": "" }
```

Nothing else changes: not the address, the method or any other card.

You can also do this yourself: open the card, click **Use Release payload**, then click **Save**.

## Check
- Re-open the card and confirm the warning is gone.
- Run Release on one test notification and confirm SAP puts it in process.
