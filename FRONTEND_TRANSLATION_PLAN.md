# Frontend Translation Plan: Swedish → English

## Overview
Translate all user-facing Swedish text in the frontend to English. This impacts 15 component files and 15 Playwright test files. Work in logical parts to minimize risk and enable incremental verification.

## Standard Build & Serve Procedure (run before EVERY verification step)

```bash
# 1. Kill any existing frontend on port 4174
pkill -f "vite preview" 2>/dev/null || true
pkill -f "node.*4174" 2>/dev/null || true
# Windows alternative if needed:
# taskkill /F /IM node.exe /FI "WINDOWTITLE eq *4174*" 2>nul || true

# 2. Full production build
cd frontend && npm run build

# 3. Serve built assets on port 4174 (background)
cd frontend && npx vite preview --port 4174 --host > ../vite-preview.log 2>&1 &
sleep 3  # wait for server to be ready

# 4. Verify server is up
curl -s http://localhost:4174 > /dev/null && echo "✅ Frontend ready on 4174" || echo "❌ Frontend failed to start"
```

> Run this before **every** verification step below. Tests use `BASE_URL = "http://localhost:4174"`.

---

## Part 1: Landing Page & Auth Flow
**Files:** `Landing.tsx`, `ChangePasswordModal.tsx`, `UserModal.tsx`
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

### Test Updates (auth.spec.ts)
- `text=Skapa konto` → `text=Create account`
- `text=Jag har redan ett konto` → `text=I already have an account`
- `input[placeholder="Användarnamn"]` → `input[placeholder="Username"]`
- `input[placeholder="E-post"]` → `input[placeholder="Email"]`
- `input[placeholder="För- och efternamn"]` → `input[placeholder="Full name"]`
- `input[placeholder="Lösenord"]` → `input[placeholder="Password"]`
- `text=Användarnamnet är redan upptaget` → `text=Username already taken`

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/auth.spec.ts tests/landing-delete.spec.ts
```
- Run auth tests — all pass
- Run landing-delete test — all pass
- Visual check: open `http://localhost:4174` — landing page shows English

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

### Test Updates
- `input[placeholder="Ny lista"]` → `input[placeholder="New list"]`
- `button[aria-label="Tillbaka till listor"]` → `button[aria-label="Back to lists"]`
- `button[aria-label="Sök"]` → `button[aria-label="Search"]`

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/user-flow.spec.ts -g "navigering"
cd frontend && npx playwright test tests/search.spec.ts -g "användare kan söka"
```
- Run navigation tests — all pass
- Visual check: create list, verify English labels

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

### Test Updates (user-flow.spec.ts)
- `input[placeholder="Lägg till en vara..."]` → `input[placeholder="Add an item..."]`
- `button[aria-label="Markera som favorit"]` → `button[aria-label="Add to favorites"]`
- `button[aria-label="Ta bort favorit"]` → `button[aria-label="Remove from favorites"]`
- `text=Slutförda (5)` → `text=Completed (5)`
- `button[aria-label="Tillbaka till listor"]` → `button[aria-label="Back to lists"]`

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/user-flow.spec.ts -g "skapa lista"
cd frontend && npx playwright test tests/collaboration.spec.ts
```
- Run main user flow test — all pass
- Run collaboration test — all pass
- Visual check: add items, star, complete, verify English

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

### Test Updates (search.spec.ts)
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
- Visual check: open search, verify English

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

### Test Updates (share.spec.ts)
- Update all selectors to English equivalents

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/share.spec.ts
```
- Share modal tests pass
- Visual check: share list, invite, remove member

---

## Part 6: Admin Panel
**Files:** `AdminView.tsx`, `AdminTabs.tsx`, `AdminItems.tsx`, `AdminRecent.tsx`, `AdminUsers.tsx`, `AdminLists.tsx`
**Tests:** `admin.spec.ts`, `admin-tabs.spec.ts`, `admin-pagination.spec.ts`, `admin-users.spec.ts` (if exists)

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

### Test Updates
- `admin.spec.ts`: update all text selectors
- `admin-tabs.spec.ts`: update tab labels
- `admin-pagination.spec.ts`: update pagination text

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/admin.spec.ts tests/admin-tabs.spec.ts tests/admin-pagination.spec.ts
```
- All admin tests pass
- Visual check: navigate all admin tabs

---

## Part 7: Offline, PWA, Profile Modal, No-Fetch-Loop
**Files:** (no component changes — these test files only)
**Tests:** `offline.spec.ts`, `pwa.spec.ts`, `pwa-offline.spec.ts`, `profile-modal.spec.ts`, `no-fetch-loop.spec.ts`, `online-connection.spec.ts`

### Test Updates
- Update any hardcoded Swedish selectors in these test files

### Verification

**Before running tests, execute the [Standard Build & Serve Procedure](#standard-build--serve-procedure-run-before-every-verification-step).**

```bash
cd frontend && npx playwright test tests/offline.spec.ts tests/pwa.spec.ts tests/pwa-offline.spec.ts tests/profile-modal.spec.ts tests/no-fetch-loop.spec.ts tests/online-connection.spec.ts
```
- All pass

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

## Execution Order Summary

| Part | Components | Tests | Est. Time |
|------|------------|-------|-----------|
| 1 | Landing, ChangePassword, UserModal | auth, landing-delete | 30 min |
| 2 | ListsView | user-flow (nav), search | 20 min |
| 3 | ItemsView, AddItemFooter | user-flow (main), collaboration | 30 min |
| 4 | SearchView | search | 15 min |
| 5 | ShareModal, ConfirmModal | share | 15 min |
| 6 | AdminView, AdminTabs, AdminItems, AdminRecent, AdminUsers, AdminLists | admin, admin-tabs, admin-pagination | 30 min |
| 7 | (test-only files) | offline, pwa, pwa-offline, profile-modal, no-fetch-loop, online-connection | 15 min |
| 8 | Full regression | all | 10 min |

**Total: ~2.5 hours**

---

## Verification Checklist Per Part
- [ ] Component files edited and saved
- [ ] Test files updated to match new English text
- [ ] `npx playwright test <relevant-tests>` — all pass
- [ ] Manual visual check in browser at `http://localhost:4174`
- [ ] No console errors
- [ ] Git diff shows only expected changes

---

## Notes
- Keep `buttonLabel="+"` in AddItemFooter (already symbolic)
- List names created by users (e.g., "Handla mat") stay as-is — only UI chrome translates
- Date formatting in AdminRecent uses `toLocaleString('sv-SE')` — change to `'en-US'`
- Aria-labels must match visible text for accessibility