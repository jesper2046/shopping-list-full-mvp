# Plan: Landingssida, admin-sida, HTTPS och rensning

## Mål
- En separat landningssida (vit, desktop-fokuserad) som säljer in appen
- Admin-sida (admin/admin) för att se alla användare, deras listor, antal varor, senaste inloggning
- HTTPS stöd för lokal utveckling
- Ta bort animationer och testimonials från appen (flytta testimonials till landingssidan)
- Allt körs lokalt, ingen AWS-deploy

## Vad som ska göras

### 1. Landningssida (`frontend/landing/`)
- Separat HTML-sida, inte en del av React-appen
- Vit tema, inte dark mode
- Desktop-först (max-width ~1000px, centrerat)
- Bild på appen i mobil (använd befintliga mockups)
- Rubrik, underrubrik, CTA-knapp som länkar till inloggningssidan
- Testimonials (flyttade från appen)
- Relevanta bilder/ikoner för att sälja in appen
- Ingen animation från appen

### 2. Admin-sida (del av React-appen)
- Ny view: `admin`
- Login: `admin` / `admin`
- Lista alla användare med: användarnamn, e-post, senast inloggad
- För varje användare: vilka listor de har skapat och hur många varor per lista
- Kan INTE se vilka varor som finns i listorna
- Backend-endpoints: `/api/admin/users`, `/api/admin/users/:id/lists`

### 3. Backend-ändringar
- Ny endpoint: `GET /api/admin/users` – returnerar alla användare med senaste inloggning
- Ny endpoint: `GET /api/admin/users/:id/lists` – returnerar listor och item-count per användare
- Middleware för admin-autentisering (enkelt: kolla username === 'admin' eller särskild admin-roll)
- Spara `last_login` i users-tabellen vid inloggning

### 4. Frontend-ändringar (app)
- Ta bort word cloud animation från landing-vyn
- Ta bort testimonials från landing-vyn
- Lägg till admin-view och admin-länk

### 5. HTTPS lokalt
- Skapa self-signed certifikat (mkcert eller openssl)
- Backend körs på HTTPS lokalt
- Frontend proxy till HTTPS-backend

## Sekvens
1. Skapa landingssida (HTML + Tailwind CDN)
2. Backend: admin-endpoints + last_login
3. Frontend: admin-view + ta bort animationer/testimonials
4. HTTPS lokalt
5. Testa allt lokalt
