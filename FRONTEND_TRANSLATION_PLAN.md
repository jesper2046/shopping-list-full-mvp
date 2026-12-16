# Frontend Translation Plan: Swedish → English

## Overview
Translate all user-facing Swedish text in the frontend to English. This impacts 15 component files and 14 Playwright test files. Work in logical parts to minimize risk and enable incremental verification.

**No Swedish should remain** — including test titles (`test("...")`), test descriptions, comments, and selectors.

---

## Standard Build & Serve Procedure (run before EVERY verification step)

```bash
# 1. Kill any existing frontend on port 4174 (Windows + git-bash compatible)
# Try pkill first (works in git-bash), fallback to taskkill for native Windows
(pkill -f "vite preview" 2>/dev/null || true) && (taskkill /F /IM node.exe /FI "WINDOWTITLE eq *vite*" 2>nul || true) || true

# 2. Full production build
cd frontend && npm run build

# 3. Serve built assets on port 4174 (background)
cd frontend && npx vite preview --port 4174 --host > ../vite-preview.log 2>&1 &
sleep 3  # wait for server to be ready

# 4. Verify server is up
curl -s http://localhost:4174 > /dev/null && echo "✅ Frontend ready on 4174" || echo "❌ Frontend failed to start"
```

> Run this before **every** verification step below. Tests use `BASE_URL = "http://localhost:4174"`.
> Log file: `shopping-list-full-mvp/vite-preview.log`

---

## Part 1: Landing Page & Auth Flow
**Files:** `Landing.tsx`, `ChangePasswordModal.tsx`, `UserModal.tsx`
**Strings distributed across 3 files:** Landing.tsx (hero + general auth), ChangePasswordModal.tsx (password change flow), UserModal.tsx (profile actions)
**Tests:** `auth.spec.ts`, `landing-delete.spec.ts`

### Component Changes
| Swedish | English |
|---------|---------|
| Den enkla listan för dig och din familj | The simple list for you and your family |
| Skapa konto | Create account |
| Jag har redan ett konto | I already have an account |
| Byt lösenord | Change password |
| Avbryt | Cancel |
| Nuvarande lösenord | Current password |
| Nytt lösenord (minst 6 tecken) | New password (min 6 chars) |
| Bekräfta nytt lösenord | Confirm new password |
| Alla fält måste fyllas i | All fields are required |
| Nytt lösenord måste vara minst 6 tecken | New password must be at least 6 characters |
| Nytt lösenord och bekräftelse matchar inte | New password and confirmation don't match |
| Lösenordet är ändrat | Password changed |
| Lösenordsbyte misslyckades | Password change failed |
| Sparar… | Saving… |
| Spara lösenord | Save password |
| Användarprofil | Profile |
| Stäng profil | Close profile |
| Profilbild | Profile picture |
| Logga ut | Log out |

### Test Updates — `auth.spec.ts`
- Test titles: `"registrering: visar formulär..."` → `"registration: shows form..."`, `"inloggning: visar formulär..."` → `"login: shows form..."`, etc. (all Swedish titles → English)
- `text=Skapa konto` → `text=Create account`
- `text=Jag har redan ett konto` → `text=I already have an account`
- `input[placeholder="Användarnamn"]` → `input[placeholder="Username"]`
- `input[placeholder="E-post"]` → `input[placeholder="Email"]`
- `input[placeholder="För- och efternamn"]` → `input[placeholder="Full name"]`
- `input[placeholder="Lösenord"]` → `input[placeholder="Password"]`
- `text=Användarnamnet är redan upptaget` → `text=Username already taken`

### Test Updates — `landing-delete.spec.ts`
- Test titles: `"Landingssida: visar hero..."` → `"Landing page: shows hero..."`, `"Borttagning: ta bort lista..."` → `"Deletion: delete list..."`, etc.
- `text=Den enkla listan för dig och din familj` → `text=The simple list for you and your family`
- `text=Skapa konto` → `text=Create account`
- `text=Jag har redan ett konto` → `text=I already have an account`
- `input[placeholder="Användarnamn"]` → `input[placeholder="Username"]`
- `input[placeholder="E-post"]` → `input[placeholder="Email"]`
- `input[placeholder="För- och efternamn"]` → `input[placeholder="Full name"]`
- `input[placeholder="Lösenord"]` → `input[placeholder="Password"]`
- `input[placeholder="Ny lista"]` → `input[placeholder="New list"]`
- `button[aria-label="Ta bort lista"]` → `button[aria-label="Delete list"]`
- `text="Ta bort lista"` (modal title) → `text="Delete list"`
- `button:has-text("Ta bort")` (modal confirm) → `button:has-text("Delete")`
- `text=Slutförda (2)` → `text=Completed (2)`

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/auth.spec.ts tests/landing-delete.spec.ts
```
- Run auth tests — all pass
- Run landing-delete test — all pass
- Visual check: open `http://localhost:4174` — landing page shows English, **aria-labels match visible text**

---

## Part 2: Lists View (Main Dashboard)
**Files:** `ListsView.tsx`
**Tests:** `user-flow.spec.ts` (nav tests), `search.spec.ts` (list creation)

### Component Changes
| Swedish | English |
|---------|---------|
| Laddar listor... | Loading lists... |
| Inga listor ännu. Skapa din första lista nedan! | No lists yet. Create your first list below! |
| vara / varor | item / items |
| Dela lista | Share list |
| Ta bort lista | Delete list |
| Är du säker på att du vill ta bort den här listan? Alla varor i listan kommer också att tas bort. | Are you sure you want to delete this list? All items in the list will also be deleted. |
| Ta bort | Delete |
| Avbryt | Cancel |
| Ny lista | New list |
| Användarmeny | User menu |
| Sök | Search |

### Test Updates — `user-flow.spec.ts` (navigation tests)
- Test titles: `"navigering: lista → varor → tillbaka till listor"` → `"navigation: list → items → back to lists"`, `"navigering: texten Listor är klickbar"` → `"navigation: Lists text is clickable"`
- `input[placeholder="Ny lista"]` → `input[placeholder="New list"]`
- `button[aria-label="Tillbaka till listor"]` → `button[aria-label="Back to lists"]`
- `button[aria-label="Sök"]` → `button[aria-label="Search"]`
- `text=Listor` (heading) → `text=Lists`

### Test Updates — `search.spec.ts` (list creation steps)
- `input[placeholder="Ny lista"]` → `input[placeholder="New list"]`
- `button[aria-label="Tillbaka till listor"]` → `button[aria-label="Back to lists"]`
- `button[aria-label="Sök"]` → `button[aria-label="Search"]`

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/user-flow.spec.ts -g "navigation"
cd frontend && npx playwright test tests/search.spec.ts -g "user can search"
```
- Run navigation tests — all pass
- Visual check: create list, verify English labels, **aria-labels match visible text**

---

## Part 3: Items View (List Detail)
**Files:** `ItemsView.tsx`, `AddItemFooter.tsx`
**Tests:** `user-flow.spec.ts` (main flow), `collaboration.spec.ts`

### Component Changes
| Swedish | English |
|---------|---------|
| Tillbaka till listor | Back to lists |
| Listor | Lists |
| Dela lista | Share list |
| Redigera vara | Edit item |
| Ta bort favorit | Remove from favorites |
| Markera som favorit | Add to favorites |
| Laddar varor... | Loading items... |
| Inga varor i listan ännu. Lägg till din första vara ovan! | No items in list yet. Add your first item above! |
| Slutförda ({n}) | Completed ({n}) |
| Lägg till en vara... | Add an item... |
| Lägg till (aria-label) | Add |

### Test Updates — `user-flow.spec.ts` (main flow test)
- Test title: `"skapa lista, lägg till 10 varor, markera klara, stjärnmärkning"` → `"create list, add 10 items, mark complete, star items"`
- `input[placeholder="Lägg till en vara..."]` → `input[placeholder="Add an item..."]`
- `button[aria-label="Markera som favorit"]` → `button[aria-label="Add to favorites"]`
- `button[aria-label="Ta bort favorit"]` → `button[aria-label="Remove from favorites"]`
- `text=Slutförda (5)` → `text=Completed (5)`
- `button[aria-label="Tillbaka till listor"]` → `button[aria-label="Back to lists"]`

### Test Updates — `collaboration.spec.ts`
- Update any Swedish selectors (check file for placeholders, aria-labels)

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/user-flow.spec.ts -g "create list"
cd frontend && npx playwright test tests/collaboration.spec.ts
```
- Run main user flow test — all pass
- Run collaboration test — all pass
- Visual check: add items, star, complete, verify English, **keep `buttonLabel="+"` as symbolic, aria-labels match visible text**

---

## Part 4: Search View
**Files:** `SearchView.tsx`
**Tests:** `search.spec.ts`

### Component Changes
| Swedish | English |
|---------|---------|
| Sök | Search |
| Sök efter vara… | Search for item… |
| Avbryt | Cancel |
| Rensa sökning | Clear search |
| Söker… | Searching… |
| Inga träffar för "{query}" | No results for "{query}" |
| Vad letar du efter? Du kan söka i uppgifter, steg och anteckningar | What are you looking for? You can search items, steps, and notes |
| Lista: {name} | List: {name} |

### Test Updates — `search.spec.ts`
- Test titles: `"användare kan söka efter uppgifter..."` → `"user can search for items..."`, `"sökning utan träffar visar inga träffar-meddelande"` → `"search with no results shows no results message"`
- `input[placeholder="Sök efter vara…"]` → `input[placeholder="Search for item…"]`
- `button[aria-label="Sök"]` → `button[aria-label="Search"]`
- `text=/Inga träffar för/` → `text=/No results for/`
- `text="Lista: Handla mat"` → `text="List: Handla mat"` (list name stays as-is)

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/search.spec.ts
```
- All search tests pass
- Visual check: open search, verify English, **aria-labels match visible text**

---

## Part 5: Share Modal & Confirm Modal
**Files:** `ShareModal.tsx`, `ConfirmModal.tsx`
**Tests:** `share.spec.ts`

### Component Changes
| Swedish | English |
|---------|---------|
| Dela "{listName}" | Share "{listName}" |
| Medlemmar | Members |
| Inga andra medlemmar | No other members |
| Ta bort {username} | Remove {username} |
| Användarnamn | Username |
| t.ex. anna | e.g. anna |
| Bjuder in... | Inviting... |
| Bjud in | Invite |
| Du är inte ägare till den här listan och kan inte bjuda in medlemmar. | You are not the owner of this list and cannot invite members. |
| Kunde inte ladda medlemmar | Could not load members |
| Inbjudan skickad | Invitation sent |
| Inbjudan misslyckades | Invitation failed |
| Medlem borttagen | Member removed |
| Kunde inte ta bort medlem | Could not remove member |
| Stäng | Close |
| Ta bort (default) | Delete (default) |
| Avbryt (default) | Cancel (default) |

### Test Updates — `share.spec.ts`
- Test titles: `"ägare ser dela-ikonen och kan öppna/stänga dela-modal"` → `"owner sees share icon and can open/close share modal"`, `"två användare kan registreras och loggas in"` → `"two users can register and log in"`
- `input[placeholder="Ny lista"]` → `input[placeholder="New list"]`
- `button[aria-label="Dela lista"]` → `button[aria-label="Share list"]`
- `h2:has-text("Dela")` → `h2:has-text("Share")`
- `input[placeholder="t.ex. anna"]` → `input[placeholder="e.g. anna"]`
- `button:has-text("Bjud in")` → `button:has-text("Invite")`
- `button[aria-label="Stäng"]` → `button[aria-label="Close"]`

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/share.spec.ts
```
- Share modal tests pass
- Visual check: share list, invite, remove member, **aria-labels match visible text**

---

## Part 6: Admin Panel
**Files:** `AdminView.tsx`, `AdminTabs.tsx`, `AdminItems.tsx`, `AdminRecent.tsx`, `AdminUsers.tsx`, `AdminLists.tsx`
**Tests:** `admin.spec.ts`, `admin-tabs.spec.ts`, `admin-pagination.spec.ts`

### Component Changes
| Swedish | English |
|---------|---------|
| Admin – dashboard | Admin – dashboard |
| Användarmeny | User menu |
| Användare | Users |
| Listor | Lists |
| Varor | Items |
| Översikt | Overview |
| Statistik och snabbåtgärder | Stats & quick actions |
| Hantera användare | Manage users |
| Alla listor i systemet | All lists in system |
| Alla varor i systemet | All items in system |
| Laddar... | Loading... |
| Inga ... hittades | No ... found |
| Alla användare | All users |
| Alla listor | All lists |
| Alla varor | All items |
| Uppdatera | Refresh |
| Ägare: {name} | Owner: {name} |
| vara/varor | item/items |
| Ny användare / Ny lista / Ny vara | New user / New list / New item |
| Senaste händelser | Recent events |
| Aldrig inloggad | Never logged in |
| ← Föregående | ← Previous |
| Sida {x} av {y} | Page {x} of {y} |
| Nästa → | Next → |
| Klar / Öppen | Done / Open |
| ★ Favorit | ★ Favorite |
| **Date locale** `toLocaleString('sv-SE')` → `toLocaleString('en-US')` **[code change: format runtime, not UI text]** |

### Test Updates — `admin.spec.ts`
- Test titles: translate all Swedish → English
- Update all text selectors to English equivalents

### Test Updates — `admin-tabs.spec.ts`
- Test titles: translate all Swedish → English
- Tab labels: `"Översikt"` → `"Overview"`, `"Användare"` → `"Users"`, `"Listor"` → `"Lists"`, `"Varor"` → `"Items"`

### Test Updates — `admin-pagination.spec.ts`
- Test titles: translate all Swedish → English
- Pagination text: `"← Föregående"` → `"← Previous"`, `"Sida {x} av {y}"` → `"Page {x} of {y}"`, `"Nästa →"` → `"Next →"`

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/admin.spec.ts tests/admin-tabs.spec.ts tests/admin-pagination.spec.ts
```
- All admin tests pass
- Visual check: navigate all admin tabs, **aria-labels match visible text**

---

## Part 7: Offline, PWA, Profile Modal
**Files:** (no component changes — these test files only)
**Tests:** `offline.spec.ts`, `pwa.spec.ts`, `pwa-offline.spec.ts`, `profile-modal.spec.ts`, `online-connection.spec.ts`

### Test Updates — `profile-modal.spec.ts`
- Test title: `"profil-popupen har stor avatar och enkel stängknapp"` → `"profile popup has large avatar and simple close button"`
- `getByRole('button', { name: 'Användarmeny' })` → `getByRole('button', { name: 'User menu' })`
- `getByRole('button', { name: 'Stäng profil' })` → `getByRole('button', { name: 'Close profile' })`
- `getByRole('img', { name: 'Profilbild' })` → `getByRole('img', { name: 'Profile picture' })`
- `getByRole('heading', { name: 'Profil', exact: true })` → `getByRole('heading', { name: 'Profile', exact: true })`
- `getByRole('button', { name: 'Byt lösenord' })` → `getByRole('button', { name: 'Change password' })`
- `getByRole('button', { name: 'Logga ut' })` → `getByRole('button', { name: 'Log out' })`

### Test Updates — Other test files
- `offline.spec.ts`, `pwa.spec.ts`, `pwa-offline.spec.ts`, `online-connection.spec.ts`: translate test titles and any Swedish selectors to English

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/offline.spec.ts tests/pwa.spec.ts tests/pwa-offline.spec.ts tests/profile-modal.spec.ts tests/online-connection.spec.ts
```
- All pass, **aria-labels match visible text**

---

## Part 8: Full Regression
**Run all tests together**

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test
```
- All 15 test files pass
- No regressions

---

## Cleanup After Verification
After each part's verification, kill the background preview server:

```bash
(pkill -f "vite preview" 2>/dev/null || true) && (taskkill /F /IM node.exe /FI "WINDOWTITLE eq *vite*" 2>nul || true) || true
```

---

## Execution Order Summary

| Part | Components | Tests | Est. Time |
|------|------------|-------|-----------|
| 1 | Landing, ChangePassword, UserModal | auth, landing-delete | 30 min |
| 2 | ListsView | user-flow (nav), search | 20 min |
| 3 | ItemsView, AddItemFooter | user-flow (main), collaboration | 30 min |
| 4 | SearchView | search | 15 min |
| 5 | ShareModal, ConfirmModal | share | 15 min |
| 6 | AdminView, AdminTabs, AdminItems, AdminRecent, AdminUsers, AdminLists | admin, admin-tabs, admin-pagination | 30 min |
| 7 | (test-only files) | offline, pwa, pwa-offline, profile-modal, online-connection | 15 min |
| 8 | Full regression | all | 10 min |

**Total: ~2.5 hours**

---

## Verification Checklist Per Part
- [ ] Component files edited and saved
- [ ] Test files updated: **titles, selectors, comments** — no Swedish remains
- [ ] [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step) executed
- [ ] `npx playwright test <relevant-tests>` — all pass
- [ ] Manual visual check in browser at `http://localhost:4174`
- [ ] No console errors
- [ ] **Aria-labels match visible text for accessibility**
- [ ] Git diff shows only expected changes
- [ ] Cleanup background preview server

---

## Notes
- Keep `buttonLabel="+"` in AddItemFooter (already symbolic)
- List names created by users (e.g., "Handla mat") stay as-is — only UI chrome translates
- Date formatting in `AdminRecent.tsx`: `toLocaleString('sv-SE')` → `toLocaleString('en-US')`
- Aria-labels must match visible text for accessibility
- `npm run build` = `tsc && vite build` (verified in package.json)
- Log file: `shopping-list-full-mvp/vite-preview.log`