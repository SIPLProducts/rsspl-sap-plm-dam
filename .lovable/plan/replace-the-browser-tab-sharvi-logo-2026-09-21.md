# Replace the browser-tab Sharvi logo

## Scope
- Use the uploaded **renvion** logo only for the browser tab icon.
- Remove its white background so the favicon has transparency.
- Keep the existing tab position and dimensions; leave the sidebar, login page, screens, and application behavior unchanged.

## Implementation
1. Create a transparent, square favicon from the uploaded logo, preserving its proportions and centering it without stretching.
2. Update the page favicon reference to use the new image and remove the old fallback icon so browsers do not continue showing it.
3. Verify the new favicon loads in the browser tab and that no other branding or functionality changed.

## Technical details
- The favicon will be a real optimized PNG in the public app files, not a remote image reference.
- Existing page title, social sharing metadata, PWA icons, and in-app SAP PM branding will remain unchanged.
