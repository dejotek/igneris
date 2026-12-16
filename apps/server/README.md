# Igneris — Server

Backend aplikacji Igneris, wspierającej zarządzanie działalnością organizacyjną i operacyjną jednostki Ochotniczej Straży Pożarnej (OSP).

Aplikacja serwerowa udostępnia REST API dla klienta mobilnego. Docelowo odpowiada za uwierzytelnianie, zarządzanie członkami, kontrolę terminów badań i szkoleń, ewidencję sprzętu, pojazdów, inwentaryzację oraz generowanie raportów.

## Technologie

- Node.js 24 LTS
- TypeScript (ESM)
- NestJS
- PostgreSQL
- Vitest i Supertest
- Docker Compose
- pnpm Workspace

## Wymagania

- Node.js 24 LTS oraz pnpm w wersji określonej w głównym `package.json`.
- Docker z Docker Compose (v2, z obsługą Compose Watch i `initial_sync`).

## Instalacja zależności

Wszystkie zależności instalujemy w głównym katalogu repozytorium (`igneris/`), a nie osobno w katalogach aplikacji:

```bash
pnpm install
```

## Konfiguracja środowiska

Skopiuj główny plik `.env.example` do `.env`, jeżeli jeszcze nie istnieje. W PowerShellu, z głównego katalogu repozytorium:

```powershell
Copy-Item .env.example .env
```

| Zmienna                         | Znaczenie                                                     | Przykład lokalny         |
| ------------------------------- | ------------------------------------------------------------- | ------------------------ |
| `SERVER_PORT`                   | Port API na komputerze                                        | `3000`                   |
| `POSTGRES_DB`                   | Nazwa bazy danych                                             | `igneris`                |
| `POSTGRES_USER`                 | Użytkownik bazy danych                                        | `igneris`                |
| `POSTGRES_PASSWORD`             | Hasło bazy danych                                             | Wartość z `.env.example` |
| `POSTGRES_PORT`                 | Port PostgreSQL na komputerze                                 | `5432`                   |
| `ADMINER_PORT`                  | Port Adminera                                                 | `8080`                   |
| `MAILPIT_SMTP_PORT`             | Port SMTP Mailpit na komputerze                               | `1025`                   |
| `MAILPIT_UI_PORT`               | Port panelu WWW Mailpit na komputerze                         | `8025`                   |
| `VERIFICATION_CODE_HMAC_SECRET` | Sekret serwerowy HMAC-SHA256 (min. 32 bajty)                  | Wartość z `.env.example` |
| `SMTP_HOST`                     | Adres serwera SMTP (`mailpit` w Docker, `localhost` lokalnie) | `mailpit` / `localhost`  |
| `SMTP_PORT`                     | Port serwera SMTP                                             | `1025`                   |
| `SMTP_SECURE`                   | Implicit TLS (`true` np. dla portu 465)                       | `false`                  |
| `SMTP_REQUIRE_TLS`              | Wymuszenie STARTTLS (bez wyłączania weryfikacji certyfikatów) | `false`                  |
| `SMTP_USER` / `SMTP_PASSWORD`   | Opcjonalne poświadczenia SMTP (puste dla Mailpit)             | Puste lokalnie           |
| `SMTP_FROM`                     | Adres nadawcy wiadomości                                      | `no-reply@igneris.local` |

Docker Compose przekazuje do backendu zmienne `PORT`, `DATABASE_*`, `VERIFICATION_CODE_HMAC_SECRET` oraz `SMTP_*` (domyślnie `SMTP_HOST=mailpit`). Przy uruchamianiu backendu lokalnie poza Dockerem plik `apps/server/.env` (na podstawie `apps/server/.env.example`) powinien wskazywać `SMTP_HOST=localhost`. Uruchomienie aplikacji nie wymaga działającego serwera SMTP.

Plik `.env` nie powinien być wersjonowany. Przykładowe dane dostępowe są przeznaczone wyłącznie do lokalnego środowiska developerskiego.

## Uruchomienie w Dockerze

Zalecaną metodą uruchamiania backendu jest Docker Compose. Poniższe polecenia wykonuj w głównym katalogu repozytorium.

### Pierwsze uruchomienie

```bash
pnpm docker:config
pnpm docker:build
pnpm docker:ps
```

### Codzienna praca

```bash
pnpm docker:up
pnpm docker:watch
```

Compose Watch synchronizuje zmiany kodu backendu z kontenerem. NestJS przeładowuje aplikację po zmianach plików źródłowych. Zmiany zależności objętych regułami Watch powodują przebudowę obrazu.

### Podstawowe polecenia

| Polecenie            | Działanie                                |
| -------------------- | ---------------------------------------- |
| `pnpm docker:up`     | Uruchamia środowisko w tle.              |
| `pnpm docker:build`  | Buduje obrazy i uruchamia środowisko.    |
| `pnpm docker:watch`  | Obserwuje i synchronizuje zmiany kodu.   |
| `pnpm docker:ps`     | Wyświetla stan kontenerów.               |
| `pnpm docker:logs`   | Wyświetla logi usług.                    |
| `pnpm docker:config` | Sprawdza konfigurację Compose.           |
| `pnpm docker:down`   | Zatrzymuje i usuwa kontenery środowiska. |

Zakończenie Watch przez `Ctrl+C` nie powinno zatrzymać kontenerów uruchomionych wcześniej w tle. Dane bazy pozostają w wolumenie po `pnpm docker:down`. Nie używaj `docker compose down -v`, jeśli chcesz je zachować.

### Dostęp do usług

| Usługa       | Adres / port          |
| ------------ | --------------------- |
| REST API     | http://localhost:3000 |
| PostgreSQL   | `127.0.0.1:5432`      |
| Adminer      | http://localhost:8080 |
| Mailpit UI   | http://localhost:8025 |
| Mailpit SMTP | `127.0.0.1:1025`      |

Adresy odpowiadają domyślnym portom w `.env.example`. API jest dostępne także w sieci lokalnej na adresie IP komputera (na potrzeby testowania aplikacji mobilnej). Korzystaj z tego środowiska w zaufanej sieci.

W Adminerze wybierz PostgreSQL, jako serwer wpisz `database`, a nazwę bazy, użytkownika i hasło pobierz z głównego `.env`.

## Uruchomienie bez Dockera

Backend można również uruchomić bezpośrednio na komputerze, z głównego katalogu repozytorium:

```bash
pnpm dev:server
```

Nie uruchamiaj go jednocześnie z kontenerem backendu na tym samym porcie. Po podłączeniu bazy danych lokalne uruchomienie będzie wymagało ustawienia odpowiednich zmiennych połączenia z PostgreSQL.

## Tworzenie konta przez CLI (`pnpm account:create`)

Zaufany operator systemu może utworzyć pierwszą jednostkę oraz konta użytkowników z rolą `ADMIN`, `SUPERVISOR` lub `MEMBER` bezpośrednio z terminala (bez uruchamiania serwera HTTP):

```bash
pnpm account:create
```

Najważniejsze zasady działania komendy:

- Komenda działa wyłącznie interaktywnie w terminalu (TTY) i nie przyjmuje hasła ani parametrów w argumentach polecenia.
- Hasło jest ukryte podczas wpisywania, musi mieć od 15 do 128 znaków Unicode (bez automatycznego przycinania) i jest haszowane algorytmem Argon2id (`m=19456 KiB`, `t=2`, `p=1`).
- Przed zapisem wyświetlane jest podsumowanie (docelowa baza danych bez poświadczeń, jednostka, znormalizowany adres e-mail, rola) i wymagane jest wyraźne potwierdzenie.
- Jeżeli w bazie nie ma jeszcze żadnej jednostki, operator może potwierdzić jej utworzenie — jednostka i konto są wówczas zapisywane atomowo w jednej transakcji. Jeżeli istnieje wiele jednostek, operacja zostaje przerwana.
- Konto utworzone przez CLI otrzymuje `status = PENDING`, `approvedAt = <bieżąca data>`, `approvedById = null` oraz `emailVerifiedAt = null`. Po zapisaniu konta komenda generuje i wysyła kod weryfikacyjny (bez wyświetlania go w terminalu). W razie błędu SMTP konto zostaje zachowane w bazie, a operator otrzymuje informację o możliwości ponownego wysłania kodu przez `POST /api/v1/auth/resend-verification-code`. Po potwierdzeniu adresu e-mail konto utworzone przez CLI przechodzi do stanu `ACTIVE`.

## Rejestracja i weryfikacja adresu e-mail (Mailpit)

Backend udostępnia endpointy uwierzytelniania chronione domyślnie globalnym `SessionAuthGuard` i `RolesGuard` (publiczne trasy oznaczone `@Public()`) oraz limitami `@nestjs/throttler`:

- `POST /api/v1/auth/register` (`@Public`, `5/min`, HTTP 202) — rejestracja konta `MEMBER` / `PENDING` i wysłanie 6-cyfrowego kodu ważnego 10 minut.
- `POST /api/v1/auth/verify-email` (`@Public`, `10/min`, HTTP 200) — potwierdzenie adresu e-mail (wymaga e-maila, hasła i kodu; maks. 5 błędnych prób).
- `POST /api/v1/auth/resend-verification-code` (`@Public`, `5/min`, HTTP 202) — ponowne wysłanie kodu (odstęp 60 s, maks. 5 kodów na godzinę).
- `POST /api/v1/auth/login` (`@Public`, `5/min`, HTTP 200, `Cache-Control: no-store`) — logowanie konta `ACTIVE`, tworzy sesję w PostgreSQL i zwraca losowy token sesyjny (32 bajty base64url, przechowywany wyłącznie jako skrót SHA-256), datę bezwzględnego wygaśnięcia (`expiresAt`, 30 dni od zalogowania; limit nieaktywności 7 dni z aktualizacją `lastActivityAt` maks. raz na 5 min) oraz dane użytkownika.
- `POST /api/v1/auth/logout` (wymaga `Authorization: Bearer <token>`, HTTP 204) — unieważnia wyłącznie bieżącą sesję.
- `GET /api/v1/auth/me` (wymaga `Authorization: Bearer <token>`, HTTP 200) — zwraca podstawowe dane zalogowanego użytkownika (`id`, `email`, `role`, `status`, `departmentId`) na podstawie aktualnego stanu w bazie.
- `POST /api/v1/auth/forgot-password` (`@Public`, `5/min`, HTTP 202) — wysyła jednorazowy kod resetowania hasła (`PASSWORD_RESET`, ważny 10 min) dla kont `ACTIVE` i `PENDING` (również niezweryfikowanych); nie modyfikuje statusu ani sesji.
- `POST /api/v1/auth/reset-password` (`@Public`, `5/min`, HTTP 204) — zmienia hasło po weryfikacji kodu `PASSWORD_RESET`, unieważnia wszystkie sesje oraz pozostałe niewykorzystane kody resetowania i weryfikacji e-maila; nie aktywuje konta ani nie wydaje tokenów.
- `POST /api/v1/auth/change-password` (wymaga `Authorization: Bearer <token>`, `5/min`, HTTP 204) — zmienia hasło po weryfikacji aktualnego hasła i unieważnia wszystkie sesje użytkownika oraz niewykorzystane kody resetowania.

### Administracja kontami (`ADMIN`)

Wszystkie trasy administracyjne wymagają uwierzytelnionego konta z rolą `ADMIN` i są ograniczone do jednostki administratora:

- `GET /api/v1/users` (HTTP 200) — lista kont jednostki z wyłączeniem `PENDING`.
- `GET /api/v1/users/pending` (HTTP 200) — lista potwierdzonych zgłoszeń (`status = PENDING`, `emailVerifiedAt != null`, `approvedAt = null`).
- `POST /api/v1/users/:id/approve` (HTTP 204) — akceptacja zgłoszenia (`ACTIVE`, `approvedAt`, `approvedById`).
- `POST /api/v1/users/:id/reject` (HTTP 204) — odrzucenie zgłoszenia (`REJECTED`, rekord pozostaje w bazie).
- `POST /api/v1/users/:id/block` (HTTP 204) — blokada aktywnego konta (`BLOCKED`), unieważnienie jego sesji oraz niewykorzystanych kodów resetowania hasła (z zakazem samoblokady i ochroną ostatniego administratora).
- `POST /api/v1/users/:id/unblock` (HTTP 204) — odblokowanie zablokowanego, wcześniej zaakceptowanego konta (`ACTIVE`, bez przywracania starych sesji).
- `PATCH /api/v1/users/:id/role` (HTTP 204) — zmiana roli aktywnego konta (`ADMIN` / `SUPERVISOR` / `MEMBER`), z unieważnieniem jego sesji, zakazem zmiany własnej roli i ochroną ostatniego administratora.

## Kompilacja i testy

Poniższe polecenia wykonuj z głównego katalogu repozytorium.

```bash
# Kompilacja
pnpm build:server

# Testy jednostkowe
pnpm test:server

# Testy end-to-end
pnpm --filter ./apps/server run test:e2e

# Pokrycie kodu testami
pnpm --filter ./apps/server run test:cov

# Lintowanie
pnpm --filter ./apps/server run lint
```

Testy integracyjne PostgreSQL w zestawie `test:e2e` wykonują operacje destrukcyjne na schemacie (czyszczenie schematu, migracje `up`/`down`) i wymagają jawnej konfiguracji wydzielonej bazy testowej przez zmienne `TEST_DATABASE_*` (plik `apps/server/.env.test` lub zmienne środowiskowe). Testy nie korzystają automatycznie z poświadczeń `DATABASE_*` i odrzucają bazę, której nazwa nie kończy się na `_test`.

### Przygotowanie lokalnej bazy testowej PostgreSQL

Należy utworzyć wydzielonego użytkownika testowego bez uprawnień superusera i bez dostępu do bazy developerskiej `igneris`, a następnie utworzyć bazę testową `igneris_test` należącą do tego użytkownika:

```sql
CREATE ROLE igneris_test LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT
  PASSWORD 'igneris_test_password';

REVOKE ALL ON DATABASE igneris FROM PUBLIC;
REVOKE ALL ON DATABASE igneris FROM igneris_test;

CREATE DATABASE igneris_test OWNER igneris_test;
```

Następnie należy skopiować szablon konfiguracji testowej w katalogu `apps/server`:

```powershell
Copy-Item apps/server/.env.test.example apps/server/.env.test
```

Plik `apps/server/.env.test` jest ignorowany przez Git i służy wyłącznie lokalnym testom integracyjnym.

| Zmienna                  | Znaczenie                              | Przykład lokalny              |
| ------------------------ | -------------------------------------- | ----------------------------- |
| `TEST_DATABASE_HOST`     | Adres hosta testowego PostgreSQL       | `localhost`                   |
| `TEST_DATABASE_PORT`     | Port testowego PostgreSQL              | `5432`                        |
| `TEST_DATABASE_NAME`     | Nazwa bazy testowej (końcówka `_test`) | `igneris_test`                |
| `TEST_DATABASE_USER`     | Wydzielony użytkownik testowy          | `igneris_test`                |
| `TEST_DATABASE_PASSWORD` | Hasło użytkownika testowego            | Wartość z `.env.test.example` |

## Struktura katalogu

```text
apps/server/
├── src/                # Kod źródłowy backendu
├── test/               # Testy end-to-end
├── Dockerfile.dev      # Obraz developerski
├── package.json        # Zależności i skrypty
└── README.md
```

## Stan projektu

Backend posiada wdrożony fundament techniczny (`IGN-T01`) oraz pełny moduł kont, uwierzytelniania i administracji użytkownikami: PostgreSQL z migracjami TypeORM (`synchronize: false`), obsługę błędów RFC 9457, Swagger (DEV), Argon2id, kody weryfikacyjne HMAC-SHA-256 z Nodemailer/Mailpit, stanowe sesje (opaque bearer tokens, limit 30 dni ważności i 7 dni nieaktywności), globalny `SessionAuthGuard`/`RolesGuard`, CLI `pnpm account:create` oraz zarządzanie kontami dla roli `ADMIN`.

## Dokumentacja

- [Opis projektu](../../README.md)
- [Dokumentacja NestJS](https://docs.nestjs.com/)
- [Dokumentacja PostgreSQL](https://www.postgresql.org/docs/)
- [Dokumentacja Docker Compose](https://docs.docker.com/compose/)
