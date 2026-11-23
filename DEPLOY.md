# Shopping List MVP – Deploy-guide (AWS eu-north-1)

Den här guiden låter dig ta bort och skapa upp hela miljön igen från grunden.

## Förutsättningar

- AWS CLI installerad och inloggad (`aws login` / `aws configure`)
- Region: `eu-north-1`
- Default VPC med minst 3 subnet
- Konto på Free Tier (t3.micro, db.t3.micro, S3 ingår i gratisperiod)

## Komponenter som skapas

| Komponent | Resurstyp | Beskrivning |
|-----------|-----------|-------------|
| Frontend | S3 bucket | Statisk webbplats med byggd React-app |
| Backend | EC2 t3.micro | Express + pg API, körs som ec2-user |
| Databas | RDS PostgreSQL db.t3.micro | Hanterad databas, schema via `schema_migrations` |
| Säkerhet | Security Groups | EC2 får prata med RDS, endast nödvändiga portar öppna |

## Steg 1: Ta bort befintlig miljö (om den finns)

```bash
aws cloudformation delete-stack --stack-name shopping-list-mvp --region eu-north-1
aws cloudformation wait stack-delete-complete --stack-name shopping-list-mvp --region eu-north-1
aws s3 rb s3://shopping-list-frontend-873775216534-eu-north-1 --force --region eu-north-1
```

## Steg 2: Skapa infrastruktur med CloudFormation

```bash
aws cloudformation create-stack \
  --stack-name shopping-list-mvp \
  --template-body file://infrastructure/cloudformation.yaml \
  --parameters \
    ParameterKey=VPCId,ParameterValue=vpc-0011916acd79a577a \
    ParameterKey=SubnetId1,ParameterValue=subnet-08c5c954ee49e521c \
    ParameterKey=SubnetId2,ParameterValue=subnet-0ea0fef19363b78d0 \
    ParameterKey=SubnetId3,ParameterValue=subnet-06dd8575b5cc4b7fe \
    ParameterKey=DBPassword,ParameterValue=ShoppingList12345 \
  --capabilities CAPABILITY_NAMED_IAM \
  --region eu-north-1
```

Vänta på att stacken blir klar:

```bash
aws cloudformation wait stack-create-complete --stack-name shopping-list-mvp --region eu-north-1
```

Hämta outputs:

```bash
aws cloudformation describe-stacks --stack-name shopping-list-mvp --region eu-north-1 --query "Stacks[0].Outputs" --output table
```

## Steg 3: Bygg och deploya frontend

Från projektets rot:

```bash
# Bygg frontend (Vite bygger utan typkontroll, fungerar trots TS-fel)
cd frontend
npx vite build

# Synka till S3
aws s3 sync dist/ s3://shopping-list-frontend-873775216534-eu-north-1 --delete --region eu-north-1
```

## Steg 4: Verifiera att allt fungerar

Backend:

```bash
curl http://<EC2-PUBLIC-IP>:8000/api/auth/check-username?username=test
```

Frontend:

```bash
curl http://shopping-list-frontend-873775216534-eu-north-1.s3-website.eu-north-1.amazonaws.com/
```

## Steg 5: Ta bort allt (när du är klar)

```bash
aws cloudformation delete-stack --stack-name shopping-list-mvp --region eu-north-1
aws cloudformation wait stack-delete-complete --stack-name shopping-list-mvp --region eu-north-1
aws s3 rb s3://shopping-list-frontend-873775216534-eu-north-1 --force --region eu-north-1
```

## Viktiga filer i repot

| Fil | Roll |
|-----|------|
| `infrastructure/cloudformation.yaml` | Hela infrastrukturen som kod |
| `infrastructure/migrations/001_init.sql` | Databasschema (körs automatiskt av backenden) |
| `infrastructure/deploy-migrations.sql` | Manuell migreringskörning (alternativ till backend-auto) |
| `backend/src/index.ts` | Backend-kod med `umzug` migreringskörare + `dotenv` |
| `frontend/src/App.tsx` | Frontend, `API`-pekar mot EC2-IP |
| `backend/package.json` | Beroenden: `express`, `pg`, `umzug`, `dotenv` |

## Anteckningar

- Backendens `UserData` i CloudFormation installerar Node.js 16 via NodeSource (Node 18/22 kräver nyare glibc än Amazon Linux 2 har).
- Backendens `.env` skapas automatiskt av CloudFormation med `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `PORT`.
- Backendens `runMigrations()` körs vid uppstart och applicerar bara nya migreringsfiler från `infrastructure/migrations/`.
- Databasen sparas i RDS och överlever omstart av EC2.
