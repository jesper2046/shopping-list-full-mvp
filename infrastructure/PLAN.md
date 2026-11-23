# Plan: Ny arkitektur för Shopping List MVP

## Mål

- Frontend hostad på **S3** (statisk webbplats)
- Riktig, hanterad SQL-databas (antingen RDS eller på EC2, helst kostnadsfri på AWS)
- Hela miljön definierad som kod via **CloudFormation**
- Databasschema kan förändras över tid via **migreringar**
- Minimum för ett riktigt system + så billigt som möjligt (AWS Free Tier)

## Rekommenderad arkitektur

```
[Användare i webbläsare]
        ↓ HTTPS/HTTP
[S3 bucket: statisk webbplats]
        ↓ API-anrop (fetch/axios), CORS
[EC2 t3.micro: Express API, port 8000]
        ↓ SQL (pg) över TLS
[RDS PostgreSQL db.t3.micro: hanterad databas]
```

## Komponenter och val

| Komponent | Val | Motivering |
|-----------|-----|------------|
| Frontend | S3 Static Website Hosting | Billigt, skalbart, ingår i AWS Free Tier |
| Backend | EC2 t3.micro + Express | Behåller nuvarande kodbas, enkel att flytta till |
| Databas | RDS PostgreSQL db.t3.micro | Hanterad (backup, patchning), "riktig" SQL-DB, ingår i Free Tier i 12 mån |
| Nätverk | Default VPC + egna Security Groups | EC2 får bara prata med RDS via Security Group |
| Infrastructure as Code | CloudFormation under `infrastructure/` | Hela miljön som kod, reproducerbar |
| Databasändringar | SQL-migrationsfiler + deploy-script | Hanterar schemaförändringar över tid |

## Korrigeringar av dina förslag

- **"Databas på EC2"** → Avrådat. Du måste själv sköta backup, säkerhet, patchning och uppdateringar. RDS är hanterad och ingår i Free Tier. Minimum för ett riktigt system är en hanterad databas.
- **"CloudFormation deployar allt"** → CloudFormation skapar VPC, EC2, RDS, Security Groups. Databasmigreringar (SQL-schema) körs separat mot den färdiga RDS-instansen, eftersom CloudFormation inte enkelt kan köra SQL mot en ny databas.
- **"MySQL eller PostgreSQL"** → PostgreSQL rekommenderas. Det är det vanligaste open source-valet idag, har bra JSON-stöd och striktare typning.

## Databasmigreringar (framåt)

- Mapper i `infrastructure/migrations/`: `001_init.sql`, `002_add_starred.sql`, etc.
- En spårningstabell `schema_migrations` i databasen håller reda på vilka migreringar som körts.
- Deploy-script kör bara nya migreringsfiler i ordning, så databasen kan uppdateras stegvis.

## Kostnadsuppskattning

| Komponent | AWS Free Tier (12 mån) | Efter gratisperiod |
|-----------|------------------------|--------------------|
| S3 (frontend) | $0 | ~$1–2/mån (låg trafik) |
| EC2 t3.micro (backend) | $0 | ~$7–10/mån |
| RDS PostgreSQL db.t3.micro | $0 | ~$15/mån |
| **Totalt** | **$0** | **~$23–27/mån** |

Under de första 12 månaderna kostar miljön $0 om du håller dig inom Free Tier-gränserna.

## Nästa steg

1. Godkänn planen
2. Skapa `infrastructure/cloudformation.yaml` — definierar VPC, EC2, RDS, Security Groups, IAM
3. Skapa `infrastructure/migrations/001_init.sql` — motsvarar nuvarande SQLite-schema (användare, listor, objekt, sessioner)
4. Skapa `infrastructure/deploy-migrations.sh` — kör migreringar mot RDS
5. Uppdatera backend-koden att använda `pg` istället för `sql.js`/`better-sqlite3` och peka mot RDS via miljövariabler
6. Kör `aws cloudformation create-stack` för att sätta upp miljön

Vill du att jag fortsätter med CloudFormation-mallen och migrationsfilerna?
