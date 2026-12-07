# Plan: Språkstöd - Engelska och Svenska

## Mål

- Anvare ska kunna växla mellan **svenskt** och **engelskt** gränssnitt
- Språket ska sparas i **localStorage** och återanvändas vid nästa besök
- Alla UI-texter, meddelanden och validering ska finnas på båda språken
- Appen ska fungera som **mobile-first** på båda språken
- Backend-valideringsfel ska visas på användarens valt språk
- Ingen påverkan på funktionalitet vid språkbyte

## Varför språktstöd?

| Reason | Details |
|--------|---------|
| **Tillgänglighet** | Stödjer olika användarbehov och preferenser |
| **Export/marknad** | Möjlighet att nå bredare publik utan att bygga en ny app |
| **Internationell användning** | Engelska krävs ofta för företagande och teknik |
| **Användarupplevelse** | Användare föredrar att kunna välja sitt modersmål |
| **Kostnad** | En app istället för två separata versioner |

## Arkitektur

```text
[Användare]
    ↓ Väljer språk (sv/en)
[Language Context Provider]
    ↓ Skickar språk till komponenter
[Hela appen] 
    ↓ Använder useTranslation() / useLanguage()
[UI-komponenter] 
    ↓ visar rätt text baserat på språk
[API-anrop] 
    ✓ Hantera både sv/eng error-meddelanden
```

## Implementerings-steg

### Steg 1: Skapa translationsfiler

Skapa två JSON-filer med alla texter:

```json
// src/locales/sv.json
{
  "appName": "The List",
  "darkMode": "Mörkt läge",
  "lightMode": "Ljust läge",
  "login": "Logga in",
  "logout": "Logga ut",
  "register": "Registrera",
  "username": "Användarnamn",
  "email": "E-post",
  "password": "Lösenord",
  "confirmPassword": "Bekräfta lösenord",
  "registerSuccess": "Konto skapat!",
  "registerError": "Fel vid registrering",
  "usernameTaken": "Användarnamnet är redan upptaget",
  "usernameTakenEn": "Username already taken",
  "requiredField": "Detta fält krävs",
  "listCreated": "Lista skapad!",
  "itemAdded": "Vara tillagd",
  "starred": "Favorit",
  "completed": "klar",
  "completedSection": "Slutförda",
  "noItems": "Inga varor i listan ännu.",
  "addItem": "Lägg till vara",
  "delete": "Ta bort",
  "edit": "Ändra",
  "admin": "Admin",
  "dashboard": "Dashboard",
  "stats": "Statistik",
  "recentEvents": "Senaste händelser",
  "pagination": "Pagination",
  "back": "Tillbaka",
  "settings": "Inställningar",
  "language": "Språk",
  "swedish": "Svenska",
  "english": "English",
  "loginFailed": "Felaktiga inloggningsuppgifter",
  "success": "Lyckades",
  "error": "Fel"
}
```

```json
// src/locales/en.json
{
  "appName": "The List",
  "darkMode": "Dark mode",
  "lightMode": "Light mode",
  "login": "Login",
  "logout": "Logout",
  "register": "Register",
  "username": "Username",
  "email": "Email",
  "password": "Password",
  "confirmPassword": "Confirm Password",
  "registerSuccess": "Account created!",
  "registerError": "Error during registration",
  "usernameTaken": "Username already taken",
  "usernameTakenSv": "Användarnamnet är redan upptaget",
  "requiredField": "This field is required",
  "listCreated": "List created!",
  "itemAdded": "Item added",
  "starred": "Favorite",
  "completed": "completed",
  "completedSection": "Completed",
  "noItems": "No items in the list yet.",
  "addItem": "Add item",
  "delete": "Delete",
  "edit": "Edit",
  "admin": "Admin",
  "dashboard": "Dashboard",
  "stats": "Stats",
  "recentEvents": "Recent events",
  "pagination": "Pagination",
  "back": "Back",
  "settings": "Settings",
  "language": "Language",
  "swedish": "Swedish",
  "english": "English",
  "loginFailed": "Invalid credentials",
  "success": "Success",
  "error": "Error"
}
```

### Steg 2: Skapa Language Context

```typescript
// src/context/LanguageContext.tsx
import { createContext, useContext, useState, useEffect } from "react";

type Language = "sv" | "en";
type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage måste användas inom LanguageProvider");
  }
  return context;
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguage] = useState<Language>(() => {
    // Kontrollera localStorage eller fallback till svenska
    const stored = typeof window !== "undefined" ? localStorage.getItem("language") : null;
    return stored === "en" ? "en" : "sv";
  });

  const toggleLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem("language", lang);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage: toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = (svKey: string, enKey: string) => {
  const { language } = useLanguage();
  return language === "sv" ? svKey : enKey;
};
```

### Steg 3: Language Switcher-komponent

```typescript
// src/components/LanguageSwitcher.tsx
import { useLanguage } from "../context/LanguageContext";

export const LanguageSwitcher = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="language-switcher">
      <button
        className={`language-btn ${language === "sv" ? "active" : ""}`}
        onClick={() => setLanguage("sv")}
        aria-label="Väga till svenska"
      >
        Svenska
      </button>
      <button
        className={`language-btn ${language === "en" ? "active" : ""}`}
        onClick={() => setLanguage("en")}
        aria-label="Switch to English"
      >
        English
      </button>
    </div>
  );
};
```

### Steg 4: Använd translation i komponenter

```typescript
// Exempel i RegisterForm.tsx
import { useTranslation } from "../context/LanguageContext";

// ...

const usernameLabel = useTranslation("username", "Username");
const passwordLabel = useTranslation("password", "Password");
const registerButton = useTranslation("register", "Register");
const usernameTaken = useTranslation("usernameTaken", "Username already taken");
const required = useTranslation("requiredField", "This field is required");

// JSX
<input placeholder={usernameLabel} />
<button onClick={...}>{registerButton}</button>
{error && <p>{usernameTaken}</p>}
```

### Steg 5: Uppdatera UI genom hela appen

Gå igenom alla komponenter och byt ut hårda texter mot `useTranslation()`-anrop. Här är de viktigaste filerna att uppdatera:

| Fil | Nyckelord att byta |
|-----|-------------------|
| RegisterForm.tsx | username, password, register, required, registerError, usernameTaken |
| LoginForm.tsx | username, password, login, loginFailed |
| App.tsx | darkMode, lightMode, appName |
| Layout.tsx | language, settings |
| ListsView.tsx | addItem, delete, starred, completed, noItems |
| Admin-panel | admin, dashboard, stats, recentEvents |

### Steg 6: Backend-stöd för båda språken

**Alternativ A: Locale från Accept-Language header**

```typescript
// I Express-requesthanterare
const acceptLanguage = req.headers["accept-language"];
const isSwedish = acceptLanguage && acceptLanguage.includes("sv");
const errorKey = isSwedish ? "usernameTakenSv" : "usernameTakenEn";
// Skicka rätt nyckel till frontend
```

**Alternativ B: Använd språkval från frontend** (rekommenderas)

Frontend skickar med `Accept-Language` eller ett språk-parametern, och backend returnerar felmeddelande baserat på vad frontend skickar med.

Enklare och mer pålitligt: Skicka alltid med språknyckel från frontend i API-anrop:

```typescript
// I API-anrop
const response = await fetch(`${API_URL}/api/auth/register`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Accept-Language": language, // "sv" eller "en"
  },
  body: JSON.stringify(data),
});
```

### Steg 7: Säkerställa full täckning

Gå igenom alla strängar i koden och säkerställ att det finns både SV och EN:

```bash
# Exempel på kontroll
grep -r "typo\|error\|success\|required" src/ --include="*.tsx" --include="*.ts" | grep -v ".json" | sort -u
```

Skapa en checklista över alla synliga texter i appen och verifiera att de har både SV och EN-nycklar.

### Steg 8: Testning

**Enhetstester:**
- Verifiera att `useTranslation` returnerar rätt text baserat på språk
- Språkbyte sparar till localStorage och återställs vid nästa laddning

**E2E-tester:**
- Testa att man kan växla språk från sv → en och tillbaka
- Kontrollera att felmeddelanden visas på rätt språk
- Säkerställ att funktioner fortfarar att fungera oavsett språk

### Steg 9: Språk i administração

- Admin-panel ska också ha språkval (eller ärvs från användarinställningar)
- Rapporter och statistik bör visas på användarens språk
- Databasinnehåll kan vara engelskt (tabellnamn, kolumner) men UI:t ska vara på valt språk

## Kostnadsbedömning

| Aktivitet | Tidsh kostnad | Beskrivning |
|-----------|---------------|-------------|
| Skapa translationsfiler | 2–3 timmar | Alla UI-texter samlas in |
| Language Context + switcher | 3–4 timmar | React context + komponent |
| Uppdatera komponenter | 6–8 timmar | Gå igenom 20+ filer |
| Backend-stöd | 2–3 timmar | Språkhantering i API:er |
| Testning | 3–4 timmar | Enhet + E2E-tester |
| **Totalt** | **≈ 2–3 arbetsdagar** | **För en helt fungerande lösning** |

## Riktlinjer för ny text

När ny text läggs till i appen:

1. **Lägg alltid till båda språken samtidigt**
2. **Använd meningsfulla nycklar** som `usernameTaken`, inte `error1`
3. **Håll nycklarna konsekventa** över filer och komponenter
4. **Undvik hårda texter** i JSX - använd alltid translation-hooks
5. **Uppdatera SUPABASE_PLAN.md** eller motsvarande planering om det behövs

## Fallgropar att undvika

1. **Glömma localStorage** - språket försvinner vid varje sidladdning
2. **Inkonsekvent nyckelhantering** - samma text har olika nycklar på olika ställen
3. **Glömma backend** - frontend-texten stämmer men backend-skickar svenska felmeddelanden till en-användare
4. **Inte testa båda språken** - bara testa på svenska och tro att engelska funkar
5. **Missa meddelanden** - hjälptext, Tooltip och fel meddelanden som glöms bort

## Lyckokriterier

- [ ] Anvare kan växla mellan sv och en via språkväljaren
- [ ] Språket sparas i localStorage och återanvänds
- [ ] Alla synliga texter finns på båda språken
- [ ] Felmeddelanden från backend visas på användarens språk
- [ ] Appen fungerar korrekt på båda språken (inget sönderbråk)
- [ ] Navigation och layout påverkas inte av språkbyte
- [ ] Tester passerar för båda språk-lägena

## Nästa steg

1. **Skapa translationsfiler** (sv.json + en.json med alla nycklar)
2. **Lägg till LanguageProvider** i rot-komponenten (vanligtvis `main.tsx` eller `App.tsx`)
3. **Lägg till LanguageSwitcher** i huvudet (högermenyn eller mobilmenyn)
4. **Byt ut hårda texter** mot `useTranslation()`-anrop en komponent i taget
5. **Testa språkbyte** och verifiera att allt ser rätt ut
6. **Uppdatera övriga komponenter** efter behov
7. **Kör igenom hela testsviten** med båda språk-lägena

Denna plan gör att språkstödet blir:
- **Enhetligt** genom hela appen
- **Underhållbart** med tydliga nycklar
- **Framtidssäkert** genom att nya texter alltid läggs till båda språken samtidigt
- **Användarvänligt** med sparad preferens och enkel växling