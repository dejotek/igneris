# Igneris — Mobile

Aplikacja mobilna Igneris przeznaczona dla członków jednostek Ochotniczej Straży Pożarnej (OSP). Jej celem jest wsparcie zarządzania członkami, terminami badań i szkoleń, sprzętem oraz gotowością wyposażenia pojazdów.

Aplikacja komunikuje się z backendem NestJS przez REST API i jest rozwijana z myślą o platformach Android i iOS.

## Technologie

- React Native
- Expo
- Expo Router
- TypeScript
- pnpm Workspace

## Wymagania

- Node.js 24 LTS oraz pnpm w wersji określonej w głównym `package.json`.
- Expo Go zgodne z wersją SDK projektu lub odpowiedni development build.
- Urządzenie fizyczne albo emulator Androida. Symulator iOS wymaga macOS i Xcode.
- Uruchomiony backend, gdy testowane funkcje korzystają z REST API.

Expo uruchamiamy bezpośrednio na komputerze, poza Dockerem. Backend i baza danych działają w Docker Compose.

## Instalacja zależności

W głównym katalogu repozytorium (`igneris/`):

```bash
pnpm install
```

Nie instalujemy zależności osobno w katalogu `apps/mobile`. Projekt korzysta ze wspólnego pliku `pnpm-lock.yaml`.

## Konfiguracja środowiska

Skopiuj `apps/mobile/.env.example` do `apps/mobile/.env`, jeżeli plik jeszcze nie istnieje. W PowerShellu, z głównego katalogu repozytorium:

```powershell
Copy-Item apps/mobile/.env.example apps/mobile/.env
```

Przykładowa zawartość pliku `apps/mobile/.env`:

```dotenv
EXPO_PUBLIC_API_URL=http://localhost:3000
```

Adres API należy dopasować do urządzenia, na którym uruchamiana jest aplikacja.

| Środowisko                              | Przykładowy adres API       |
| --------------------------------------- | --------------------------- |
| Przeglądarka na komputerze              | `http://localhost:3000`     |
| Standardowy emulator Androida           | `http://10.0.2.2:3000`      |
| Fizyczny telefon Android lub iPhone     | `http://192.168.1.105:3000` |
| Symulator iOS na komputerze z backendem | `http://localhost:3000`     |

Adres `192.168.1.105` jest przykładowy. Na Windowsie rzeczywisty adres IPv4 komputera można sprawdzić poleceniem `ipconfig`. Telefon i komputer powinny znajdować się w tej samej sieci lokalnej, a zapora sieciowa musi zezwalać na połączenie z API i Metro.

Zmienne `EXPO_PUBLIC_*` są dostępne w kodzie aplikacji i nie mogą zawierać sekretów. Lokalnego pliku `.env` nie dodajemy do repozytorium.

## Uruchomienie aplikacji

Wszystkie poniższe polecenia, o ile nie zaznaczono inaczej, wykonuj w głównym katalogu repozytorium.

### Terminal 1 — backend

```bash
pnpm docker:up
pnpm docker:watch
```

Przy pierwszym uruchomieniu środowiska użyj `pnpm docker:build` zamiast `pnpm docker:up`.

### Terminal 2 — aplikacja mobilna

```bash
pnpm dev:mobile
```

Expo uruchomi Metro Bundler. Z terminala można otworzyć aplikację na urządzeniu, emulatorze lub w przeglądarce. Na fizycznym telefonie można zeskanować kod QR za pomocą Expo Go, jeśli projekt i jego zależności są z nim zgodne.

Zmiany kodu aplikacji mobilnej obsługuje Fast Refresh, niezależnie od Docker Compose Watch.

## Podstawowe polecenia

| Polecenie                                               | Działanie                                |
| ------------------------------------------------------- | ---------------------------------------- |
| `pnpm dev:mobile`                                       | Uruchamia Expo.                          |
| `pnpm --filter ./apps/mobile exec expo start --android` | Otwiera aplikację na Androidzie.         |
| `pnpm --filter ./apps/mobile exec expo start --ios`     | Otwiera symulator iOS (macOS).           |
| `pnpm --filter ./apps/mobile exec expo start --web`     | Uruchamia aplikację w przeglądarce.      |
| `pnpm --filter ./apps/mobile exec expo start --clear`   | Uruchamia Metro z wyczyszczonym cache.   |
| `pnpm --filter ./apps/mobile exec expo start --tunnel`  | Uruchamia Metro w trybie tunelowym.      |
| `pnpm --filter ./apps/mobile exec expo lint`            | Sprawdza kod za pomocą ESLint.           |
| `pnpm --filter ./apps/mobile run typecheck`             | Sprawdza poprawność typów TypeScript.    |
| `pnpm --filter ./apps/mobile run test`                  | Uruchamia testy jednostkowe (Vitest).    |
| `pnpm --filter ./apps/mobile exec expo install --check` | Sprawdza zgodność zależności z SDK Expo. |

Tryb tunelowy dotyczy połączenia z Metro, nie udostępnia automatycznie backendu. Dostęp do API musi być zapewniony osobno.

## Instalacja dodatkowych bibliotek

Biblioteki związane z Expo instalujemy za pomocą `expo install`, aby dobrać wersje zgodne z używanym SDK. Przykład:

```bash
pnpm --filter ./apps/mobile exec expo install expo-camera
```

Pozostałe biblioteki można dodawać bezpośrednio przez pnpm:

```bash
pnpm --filter ./apps/mobile add <nazwa-pakietu>
```

Powyższe polecenia są przykładami, a nie obowiązkowym etapem instalacji projektu.

## Struktura katalogu

```text
apps/mobile/
├── assets/                 # Grafiki, ikony i pozostałe zasoby
├── src/
│   ├── app/                # Routing Expo Router: grupy (auth) i (protected)
│   ├── components/ui/      # Współdzielone komponenty UI
│   ├── lib/api/            # Klient HTTP (Fetch API) i obsługa błędów RFC 9457
│   ├── modules/
│   │   ├── auth/           # Sesje (SecureStore + Context), API i walidacja auth
│   │   └── users/          # API i dialogi administracji kontami (ADMIN)
│   └── theme/              # Podstawowa stylistyka aplikacji (kolory, typografia, odstępy)
├── .env.example            # Przykładowa konfiguracja środowiska
├── app.json                # Konfiguracja Expo (w tym expo-secure-store)
├── package.json            # Zależności i skrypty
├── vitest.config.mts       # Konfiguracja testów jednostkowych
└── README.md
```

Expo Router wykorzystuje nawigację opartą na plikach oraz `Stack.Protected`. Ekrany i układy nawigacji znajdują się w `src/app/`, a logika sesji, komunikacja z API i komponenty UI poza katalogiem routingu.

## Budowanie aplikacji

Docelowo kompilacje aplikacji Android i iOS będą wykonywane za pomocą Expo EAS Build. Aplikacja mobilna nie będzie publikowana jako kontener Docker.

Konfiguracja EAS, profili buildów i podpisywania aplikacji zostanie przygotowana w późniejszym etapie. Na obecnym etapie korzystamy z lokalnego środowiska Expo.

## Stan projektu

W aplikacji zaimplementowano fundament UI oraz pełny przepływ uwierzytelniania i zarządzania sesją (`IGN-T02-G`):

- stanowe sesje z tokenem przechowywanym w `expo-secure-store` i weryfikowanym przez `GET /api/v1/auth/me` przy starcie (z zachowaniem tokena przy braku sieci i możliwością ponowienia połączenia);
- chroniony routing (`Stack.Protected`) bez chwilowego wyświetlania chronionych ekranów podczas weryfikacji sesji;
- logowanie, rejestrację, potwierdzanie e-maila (z tymczasowym stanem hasła w pamięci), ponowne wysyłanie kodu, ekran oczekiwania na akceptację, odzyskiwanie i resetowanie hasła;
- ustawienia konta (e-mail, rola, zmiana hasła, wylogowanie z obsługą błędu sieciowego);
- sekcję administracji kontami (wyłącznie dla roli `ADMIN`): przeglądanie zgłoszeń i kont, akceptacja, odrzucanie, blokowanie, odblokowywanie oraz zmiana roli z potwierdzeniem.

Właściwy dashboard oraz pozostałe moduły biznesowe (członkowie, kwalifikacje, sprzęt, pojazdy, inwentaryzacje) zostaną dodane w kolejnych zadaniach.

## Dokumentacja

- [Opis projektu](../../README.md)
- [Dokumentacja backendu](../server/README.md)
- [Dokumentacja Expo](https://docs.expo.dev/)
- [Dokumentacja Expo Router](https://docs.expo.dev/router/introduction/)
- [Dokumentacja React Native](https://reactnative.dev/docs/getting-started)
