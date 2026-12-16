# Igneris

Aplikacja do zarządzania działalnością operacyjną i organizacyjną jednostki Ochotniczej Straży Pożarnej.

## 1. Informacje ogólne

| Obszar                    | Informacja                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------- |
| Nazwa projektu            | Igneris                                                                                                 |
| Temat pracy inżynierskiej | Aplikacja do zarządzania działalnością operacyjną i organizacyjną jednostki Ochotniczej Straży Pożarnej |
| Typ systemu               | Aplikacja mobilna współpracująca z własnym API                                                          |
| Platformy                 | Android, iOS                                                                                            |
| Backend                   | NestJS, TypeScript                                                                                      |
| Frontend                  | React Native, Expo                                                                                      |
| Baza danych               | PostgreSQL, TypeORM                                                                                     |
| Architektura              | Modularny monolit, REST API, pnpm monorepo                                                              |
| Status dokumentu          | Specyfikacja zakresu projektu i opis fundamentu technicznego                                            |

Fundament techniczny projektu (IGN-T01) jest przygotowany i podlega końcowej weryfikacji przed wydaniem `v0.1.0`. Moduły biznesowe opisane w dalszej części dokumentu stanowią plan realizacji MVP, a nie wykaz ukończonych funkcjonalności.

Igneris ma wspierać codzienną organizację pracy jednostki OSP. System porządkuje informacje o członkach, badaniach, szkoleniach, uprawnieniach, sprzęcie, pojazdach, inwentaryzacjach, wyjazdach i zbiórkach. Umożliwia szybki dostęp do historii wyposażenia, kontrolę terminów oraz przygotowanie raportów PDF.

Grupą docelową są członkowie OSP, osoby funkcyjne, osoby odpowiedzialne za sprzęt i dokumentację oraz opiekunowie MDP. Członkowie MDP są uwzględnieni w ewidencji, ale projekt nie przewiduje osobnej platformy do zarządzania MDP.

## 2. Kontekst i uzasadnienie projektu

Projekt odpowiada na problem rozproszonej dokumentacji jednostek OSP. Informacje o członkach, terminach badań i wyposażeniu mogą być przechowywane w zeszytach, arkuszach kalkulacyjnych, osobnych dokumentach lub komunikatorach, co utrudnia ich bieżącą kontrolę.

Wstępna analiza istniejących rozwiązań, wskazana w pierwotnej specyfikacji projektu, obejmowała m.in. OSPanel, e-Remiza, RemizaOSP.pl, Remiza360 i OSP Pożarnik. Igneris koncentruje się na kontroli gotowości osobowej i sprzętowej oraz uporządkowaniu dokumentacji. Szczegółowe porównanie rozwiązań rynkowych stanowi odrębny element pracy inżynierskiej.

Najważniejsze problemy:

- brak jednego miejsca do kontroli ważności badań, szkoleń i uprawnień,
- trudność w sprawdzeniu kompletności wyposażenia pojazdu,
- brak spójnej historii użycia, serwisu i zmian stanu sprzętu,
- rozproszenie danych o członkach, wyjazdach, zbiórkach i obecnościach,
- czasochłonne przygotowywanie zestawień i raportów,
- ryzyko przeoczenia terminów wymagających odnowienia.

Igneris jest narzędziem wspierającym organizację jednostki. Nie zastępuje systemów alarmowania, dysponowania sił i środków ani formalnej oceny gotowości operacyjnej.

## 3. Cel projektu

Celem projektu jest stworzenie aplikacji mobilnej ułatwiającej zarządzanie działalnością operacyjną i organizacyjną jednostki OSP oraz dostęp do informacji niezbędnych w codziennej pracy osób funkcyjnych.

Projekt opiera się na czterech głównych obszarach:

1. **Gotowość osobowa** - ewidencja członków oraz kontrola aktualności badań, szkoleń i uprawnień.
2. **Ewidencja sprzętu** - identyfikacja za pomocą kodów QR, bieżący stan techniczny i historia użycia oraz serwisu.
3. **Gotowość sprzętowa pojazdów** - ewidencja pojazdów, skrytek oraz inwentaryzacja wyposażenia.
4. **Dokumentacja i raportowanie** - raporty PDF i dostęp do informacji historycznych.

Funkcje uzupełniające obejmują historię wyjazdów, zbiórki, ćwiczenia, obecności i wyposażenie osobiste członków.

## 4. Zakres projektu

### 4.1. Zakres podstawowy (MVP)

- uwierzytelnianie, sesje i kontrola dostępu,
- ewidencja jednostki oraz członków OSP i MDP,
- terminarz badań, szkoleń i uprawnień,
- ewidencja sprzętu, kody QR i historia techniczna,
- ewidencja pojazdów i skrytek,
- inwentaryzacja wyposażenia pojazdów,
- raporty PDF dotyczące terminów, sprzętu i inwentaryzacji,
- panel główny z najważniejszymi statystykami i alertami,
- rejestrowanie istotnych operacji użytkowników.

### 4.2. Zakres uzupełniający

Funkcje planowane po zrealizowaniu podstawowych procesów:

- historia wyjazdów i zdarzeń wraz z prostą mapą lokalizacji,
- zbiórki, ćwiczenia i listy obecności,
- wyposażenie osobiste przypisane członkowi w ramach modułu sprzętu,
- dodatkowe raporty dotyczące obecności i wyposażenia osobistego.

### 4.3. Poza zakresem pracy inżynierskiej

- ranking obecności i ranking aktywności, punkty oraz wagi,
- biblioteka materiałów szkoleniowych i osobny moduł edukacyjny,
- osobny moduł treningowy oraz dedykowany system obsługi MDP,
- publiczna, samodzielna rejestracja użytkowników,
- panel administracyjny WWW jako wymagany element systemu,
- powiadomienia push i alarmowanie w czasie rzeczywistym,
- integracja z systemami alarmowania PSP,
- pełna synchronizacja offline,
- konfigurowalny przez administratora system ról i uprawnień,
- osobny CMS, mikroserwisy oraz infrastruktura kolejkowa niewynikająca z rzeczywistych potrzeb.

Panel WWW (np. Next.js), powiadomienia push oraz szersza obsługa wielu jednostek mogą stanowić kierunki dalszego rozwoju. Aplikacja mobilna musi umożliwiać wykonanie podstawowych operacji administracyjnych bez panelu WWW.

### 4.4. Założenie dotyczące jednostek OSP

MVP zakłada pracę w ramach jednej jednostki OSP. Model danych przewiduje encję `Department` oraz przypisanie danych organizacyjnych do jednostki. Pozwala to w przyszłości rozszerzyć system bez przebudowy całego modelu danych.

W MVP nie przewiduje się samodzielnego zakładania kolejnych jednostek, przełączania między nimi ani zarządzania wieloma jednostkami z jednego konta. Backend egzekwuje zakres jednostki wynikający z uwierzytelnionego konta, a nie z dowolnego identyfikatora przesłanego przez klienta.

## 5. Użytkownicy i uprawnienia

System rozróżnia konto użytkownika, profil członka jednostki oraz rolę aplikacyjną. Funkcja pełniona w OSP nie jest automatycznie rolą w systemie. Członek jednostki może być ujęty w ewidencji bez posiadania konta.

### 5.1. Administrator (`ADMIN`)

Zarządza kontami, członkami, terminami, wyposażeniem, pojazdami, inwentaryzacjami, wyjazdami, zbiórkami i raportami w obrębie swojej jednostki. Może przeglądać dziennik audytowy jednostki.

### 5.2. Opiekun (`SUPERVISOR`)

Wykonuje wybrane czynności organizacyjne: przegląda członków, tworzy zbiórki i ćwiczenia, edytuje obecności oraz przegląda terminy i wyposażenie w zakresie przyznanych uprawnień. Może aktualizować wyposażenie osobiste i generować podstawowe raporty organizacyjne. Nie zarządza kontami ani rolami.

### 5.3. Członek (`MEMBER`)

Przegląda własny profil, własne terminy, przypisane wyposażenie, historię własnych obecności oraz udostępnione informacje organizacyjne jednostki. Może skanować kody QR i odczytywać podstawowe dane sprzętu, ale nie może samodzielnie zmieniać jego stanu ani zapisywać inwentaryzacji.

### 5.4. Macierz uprawnień

Proponowana macierz stanowi punkt wyjścia do szczegółowego SRS. Wszystkie uprawnienia są ograniczone do jednostki użytkownika; dostęp do danych innych osób wymaga odpowiedniego uprawnienia i zakresu.

| Operacja                                       | Administrator | Opiekun                      | Członek           |
| ---------------------------------------------- | ------------- | ---------------------------- | ----------------- |
| Zarządzanie kontami i rolami                   | Tak           | Nie                          | Nie               |
| Zarządzanie członkami                          | Tak           | Nie                          | Nie               |
| Odczyt profili członków                        | Tak           | Zakres organizacyjny         | Własny            |
| Dodawanie i edycja terminów                    | Tak           | Nie                          | Nie               |
| Odczyt terminów                                | Tak           | Zakres organizacyjny         | Własne            |
| Odczyt sprzętu i skanowanie QR                 | Tak           | Tak                          | Podstawowe dane   |
| Zarządzanie sprzętem, historią i pojazdami     | Tak           | Nie                          | Nie               |
| Aktualizacja wyposażenia osobistego            | Tak           | Zakres organizacyjny         | Nie               |
| Przeprowadzanie i zatwierdzanie inwentaryzacji | Tak           | Nie                          | Nie               |
| Odczyt wyjazdów                                | Tak           | Tak                          | Dane udostępnione |
| Zarządzanie wyjazdami                          | Tak           | Nie                          | Nie               |
| Tworzenie zbiórek i edycja obecności           | Tak           | Zakres organizacyjny         | Nie               |
| Odczyt obecności                               | Tak           | Zakres organizacyjny         | Własne            |
| Generowanie raportów                           | Tak           | Podstawowe, w swoim zakresie | Nie               |
| Odczyt dziennika audytowego                    | Tak           | Nie                          | Nie               |

Zakres organizacyjny opiekuna oznacza wyłącznie członków powierzonych mu grup organizacyjnych (np. MDP). Domyślnie brak uprawnienia oznacza odmowę dostępu. Informacje o badaniach są ograniczone do danych potrzebnych do kontroli ich ważności; system nie gromadzi diagnoz ani dokumentacji medycznej. Szczegółowy zakres danych widocznych dla poszczególnych ról wymaga potwierdzenia w SRS.

## 6. Moduły funkcjonalne

### 6.1. Uwierzytelnianie i konta użytkowników

- logowanie przy użyciu adresu e-mail i hasła,
- pobieranie danych aktualnie zalogowanego użytkownika,
- bezpieczne przechowywanie i odświeżanie tokenów sesji,
- wylogowanie i unieważnienie sesji,
- tworzenie kont przez administratora i bezpieczna aktywacja konta,
- blokowanie kont oraz przypisywanie ustalonych ról,
- kontrola uprawnień do operacji i dostępu do poszczególnych zasobów po stronie API.

Publiczna rejestracja nie jest dostępna. Pierwsze konto administratora jest tworzone podczas inicjalizacji systemu, poza publicznym API. Szczegółowy mechanizm aktywacji konta i odzyskiwania dostępu zostanie ustalony w SRS.

### 6.2. Jednostka i członkowie

- ewidencja danych jednostki,
- dodawanie, aktualizowanie i dezaktywowanie członków,
- rozróżnienie członkostwa OSP i MDP,
- przechowywanie podstawowych danych osobowych, funkcji oraz daty przystąpienia,
- filtrowanie listy członków według rodzaju członkostwa i statusu,
- profil członka z dostępem do terminów i wyposażenia oraz, po wdrożeniu modułu zbiórek, obecności.

Wiek i staż są obliczane na podstawie dat. Dane historyczne pozostają dostępne zgodnie z uprawnieniami i ustaloną polityką retencji; dezaktywacja członka nie usuwa automatycznie powiązanej historii.

### 6.3. Badania, szkolenia i uprawnienia

Moduł umożliwia kontrolowanie aktualności dokumentów i kwalifikacji członków jednostki.

- ewidencja badań lekarskich, szkoleń oraz uprawnień,
- przypisywanie wpisów do członka,
- przechowywanie typu, nazwy, daty uzyskania i daty ważności, jeżeli dotyczy,
- odnotowanie odnowienia z zachowaniem historii poprzedniego wpisu,
- filtrowanie według członka, typu i statusu,
- prezentacja zbliżających się terminów i terminów przeterminowanych,
- generowanie raportów terminów.

Przykładowe typy wpisów: badania lekarskie, szkolenie podstawowe, KPP, szkolenie kierowcy-konserwatora oraz uprawnienia do kierowania pojazdem.

Statusy terminów:

| Status techniczny | Znaczenie                         |
| ----------------- | --------------------------------- |
| `VALID`           | Aktualny                          |
| `EXPIRING`        | Zbliża się koniec ważności        |
| `EXPIRED`         | Termin minął                      |
| `NO_EXPIRY`       | Wpis nie posiada terminu ważności |

Status jest wyliczany na podstawie daty i reguły ustalonej po stronie backendu, a nie ręcznie zmienianym polem. Proponowany próg ostrzegawczy w MVP to 30 dni. Termin ważności jest datą kalendarzową, ważną do końca wskazanego dnia. Brak daty ważności jest dopuszczalny tylko dla wpisów, które faktycznie jej nie wymagają.

### 6.4. Sprzęt i historia techniczna

Jeden moduł odpowiada za ewidencję sprzętu, identyfikację QR, historię użycia, serwis oraz wyposażenie osobiste. Nie powstają osobne moduły dla skanera QR, historii sprzętu i szafek.

- dodawanie sprzętu z nazwą, kategorią i identyfikatorem,
- nadawanie i przypisywanie unikalnego kodu QR,
- skanowanie kodu aparatem telefonu i otwieranie karty sprzętu,
- prezentacja lokalizacji, przypisania i aktualnego stanu technicznego,
- ewidencja użycia, kontroli, napraw i przeglądów,
- zapis stanu przed i po zmianie oraz osoby odpowiedzialnej,
- powiązanie wpisu historii z wyjazdem lub ćwiczeniem, jeśli odpowiedni moduł został wdrożony,
- przeglądanie chronologicznej historii sprzętu.

Statusy techniczne sprzętu:

| Status techniczny     | Znaczenie         |
| --------------------- | ----------------- |
| `OPERATIONAL`         | Sprawny           |
| `REQUIRES_INSPECTION` | Wymaga kontroli   |
| `DAMAGED`             | Uszkodzony        |
| `IN_SERVICE`          | W serwisie        |
| `RETIRED`             | Wycofany z użycia |

Zmiana stanu technicznego oraz zapis odpowiadającego jej zdarzenia historii stanowią jedną operację transakcyjną. Kod QR służy wyłącznie do identyfikacji zasobu; nie zawiera danych osobowych i nie zastępuje autoryzacji.

W ramach zakresu uzupełniającego sprzęt może być przypisany członkowi. Aplikacja pokazuje wyposażenie posiadane i wypożyczone oraz braki wynikające z listy wymaganego wyposażenia. Wymagalność i wypożyczenie nie są stanami technicznymi sprzętu.

### 6.5. Pojazdy i skrytki

- ewidencja pojazdów, nazw i numerów rejestracyjnych,
- definiowanie skrytek pojazdu,
- przypisywanie sprzętu do pojazdu lub określonej skrytki,
- przeglądanie listy wymaganego wyposażenia pojazdu,
- przenoszenie sprzętu z zachowaniem spójności aktualnego przypisania.

Pojedynczy ewidencjonowany element sprzętu nie może być jednocześnie przypisany do różnych pojazdów ani do pojazdu i członka. Oczekiwane wyposażenie pojazdu należy odróżnić od aktualnej lokalizacji sprzętu, aby możliwe było wykrywanie braków.

### 6.6. Inwentaryzacja wyposażenia pojazdu

- rozpoczęcie kontroli wybranego pojazdu,
- utworzenie listy kontrolnej na podstawie wymaganego wyposażenia,
- weryfikacja sprzętu ręcznie lub poprzez skanowanie kodów QR,
- oznaczanie obecności, braków oraz stanu technicznego,
- zapis notatek, osoby kontrolującej i daty kontroli,
- zatwierdzenie inwentaryzacji i podsumowanie braków oraz usterek,
- historia zakończonych inwentaryzacji i raport PDF.

Proponowane statusy inwentaryzacji: `DRAFT` (w trakcie) i `COMPLETED` (zakończona). Każda pozycja rozróżnia wynik sprawdzenia obecności od stanu technicznego sprzętu. Pozycja może być niezweryfikowana, obecna lub brakująca; dla obecnego sprzętu zapisywany jest również stwierdzony stan techniczny.

Zatwierdzenie wymaga sprawdzenia wszystkich pozycji. Zakończenie kontroli, aktualizacja wynikających z niej zmian stanu sprzętu i zapis historii następują w jednej transakcji. Zakończona inwentaryzacja przechowuje historyczny obraz listy kontrolnej i nie jest nadpisywana przez późniejsze zmiany wyposażenia pojazdu. Ponowienie żądania nie może utworzyć kolejnego kompletu wpisów historii dla tej samej kontroli.

### 6.7. Wyjazdy i zdarzenia (zakres uzupełniający)

- ręczne dodawanie i aktualizowanie wpisów dotyczących wyjazdów,
- ewidencja daty, typu, adresu, opisu i autora wpisu,
- sortowanie i paginacja historii zdarzeń,
- typy zdarzeń: pożar (`P`), miejscowe zagrożenie (`MZ`) oraz inne zdarzenia,
- prezentacja miejsca zdarzenia na mapie, jeśli dostępne są współrzędne,
- możliwość powiązania wykorzystanego sprzętu z wyjazdem.

Współrzędne są przechowywane w postaci dziesiętnej. Brak lokalizacji nie uniemożliwia zapisania zdarzenia. Moduł nie realizuje alarmowania ani automatycznego pobierania zgłoszeń z zewnętrznych systemów.

### 6.8. Zbiórki, ćwiczenia i obecności (zakres uzupełniający)

- tworzenie zbiórek i ćwiczeń z tematem, datą i prowadzącym,
- przypisywanie uczestników,
- zaznaczanie i aktualizowanie obecności przez uprawnioną osobę,
- prezentacja liczby uczestników i frekwencji,
- przeglądanie historii spotkań i obecności,
- generowanie prostych raportów obecności.

Dla danej pary spotkanie-członek istnieje maksymalnie jeden wpis obecności. Nie przewiduje się punktacji, wag, rankingów ani oddzielnego modułu treningowego.

### 6.9. Raporty PDF

Raporty generowane są po stronie backendu na podstawie danych dostępnych dla uwierzytelnionego użytkownika.

Raporty podstawowe:

- terminy badań, szkoleń i uprawnień,
- karta i historia sprzętu,
- wynik inwentaryzacji pojazdu wraz z listą braków i uszkodzeń.

Raporty uzupełniające, po wdrożeniu odpowiednich funkcji:

- obecności na zbiórkach i ćwiczeniach,
- wyposażenie osobiste członka.

Raport zawiera tytuł, nazwę jednostki, datę wygenerowania, zakres danych, tabelę wyników oraz podsumowanie. Aplikacja umożliwia pobranie i udostępnienie dokumentu. Raporty zawierające dane osobowe wymagają odpowiednich uprawnień, a ich wygenerowanie jest rejestrowane w dzienniku audytowym.

W MVP plik może być generowany na żądanie i zwracany bezpośrednio jako PDF. Osobne archiwum wygenerowanych plików nie jest wymagane, ponieważ źródłowe dane historyczne są przechowywane w systemie.

### 6.10. Panel główny i alerty

- podstawowe statystyki jednostki,
- liczba aktywnych członków OSP i MDP,
- zbliżające się i przeterminowane badania, szkolenia oraz uprawnienia,
- sprzęt uszkodzony lub wymagający kontroli,
- braki wykazane w ostatnich zakończonych inwentaryzacjach,
- skróty do najważniejszych modułów,
- statystyki wyjazdów i zbiórek po wdrożeniu tych funkcji.

Dane panelu głównego przygotowywane są po stronie API z uwzględnieniem uprawnień użytkownika. Alerty w MVP są widoczne w aplikacji; nie wymagają powiadomień push ani osobnego systemu harmonogramowania.

### 6.11. Dziennik audytowy

Dziennik audytowy rejestruje istotne operacje administracyjne, m.in. zmiany ról, kont, terminów, stanu sprzętu, zatwierdzanie inwentaryzacji i generowanie raportów.

Wpis obejmuje czas, identyfikator wykonawcy, jednostkę, typ operacji oraz identyfikator zasobu. Nie zapisuje haseł, tokenów ani pełnych kopii wrażliwych danych. Użytkownicy nie mogą modyfikować wpisów audytowych przez API.

Historia sprzętu opisuje zdarzenia biznesowe dotyczące wyposażenia, natomiast dziennik audytowy dokumentuje działania użytkowników systemu. Są to odrębne odpowiedzialności.

## 7. Wymagania funkcjonalne

Identyfikatory są nadane na nowo po ograniczeniu zakresu pierwotnej specyfikacji. Wymagania oznaczone jako podstawowe składają się na MVP, a uzupełniające są realizowane po jego ukończeniu.

| ID  | Wymaganie                                                                                                      | Zakres        |
| --- | -------------------------------------------------------------------------------------------------------------- | ------------- |
| F01 | Użytkownik może zalogować się, odświeżyć sesję i wylogować się.                                                | Podstawowy    |
| F02 | Administrator może tworzyć, blokować i aktualizować konta oraz przypisywać role.                               | Podstawowy    |
| F03 | API ogranicza dostęp do operacji i danych na podstawie roli, jednostki i zakresu użytkownika.                  | Podstawowy    |
| F04 | Administrator może prowadzić ewidencję członków OSP i MDP.                                                     | Podstawowy    |
| F05 | Użytkownik może przeglądać profile członków w zakresie swoich uprawnień.                                       | Podstawowy    |
| F06 | Administrator może dodawać, aktualizować i odnawiać wpisy badań, szkoleń i uprawnień.                          | Podstawowy    |
| F07 | System wylicza status ważności wpisu na podstawie jego daty ważności.                                          | Podstawowy    |
| F08 | Użytkownik może filtrować dostępne terminy według członka, typu i statusu.                                     | Podstawowy    |
| F09 | Administrator może prowadzić ewidencję sprzętu i przypisywać unikalne kody QR.                                 | Podstawowy    |
| F10 | Użytkownik może zeskanować kod QR i otworzyć dostępną kartę sprzętu.                                           | Podstawowy    |
| F11 | Uprawniony użytkownik może przeglądać historię użycia, kontroli, napraw i serwisu sprzętu.                     | Podstawowy    |
| F12 | Administrator może zarejestrować zdarzenie dotyczące sprzętu, a zmiana stanu jest zapisywana razem z historią. | Podstawowy    |
| F13 | Administrator może prowadzić ewidencję pojazdów i skrytek oraz przypisywać wyposażenie.                        | Podstawowy    |
| F14 | Administrator może rozpocząć inwentaryzację pojazdu i zweryfikować oczekiwane wyposażenie.                     | Podstawowy    |
| F15 | Administrator może zatwierdzić kontrolę po sprawdzeniu wszystkich pozycji.                                     | Podstawowy    |
| F16 | System przechowuje historyczne wyniki inwentaryzacji niezależnie od późniejszych zmian wyposażenia.            | Podstawowy    |
| F17 | Uprawniony użytkownik może wygenerować i pobrać raport PDF z terminów, historii sprzętu lub inwentaryzacji.    | Podstawowy    |
| F18 | Panel główny prezentuje dostępne statystyki, terminy i braki sprzętowe.                                        | Podstawowy    |
| F19 | System rejestruje istotne operacje administracyjne w dzienniku audytowym.                                      | Podstawowy    |
| F20 | Aplikacja informuje o błędach oraz wynikach operacji zapisu.                                                   | Podstawowy    |
| F21 | Administrator może ewidencjonować wyjazdy i powiązany z nimi sprzęt.                                           | Uzupełniający |
| F22 | Użytkownik może przeglądać dostępne zdarzenia i ich lokalizację na mapie.                                      | Uzupełniający |
| F23 | Administrator lub uprawniony opiekun może tworzyć zbiórki i ćwiczenia oraz prowadzić listy obecności.          | Uzupełniający |
| F24 | Użytkownik może przeglądać dostępne dane o obecnościach.                                                       | Uzupełniający |
| F25 | Uprawniony użytkownik może ewidencjonować wyposażenie osobiste, wypożyczenia i braki członka.                  | Uzupełniający |
| F26 | Uprawniony użytkownik może generować raporty obecności i wyposażenia osobistego.                               | Uzupełniający |

## 8. Wymagania niefunkcjonalne

| ID   | Obszar             | Wymaganie                                                                                                                                                                                                                                                                                            |
| ---- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NF01 | Użyteczność        | Interfejs powinien być prosty, czytelny i dostosowany do użytkowania na telefonie.                                                                                                                                                                                                                   |
| NF02 | Responsywność      | Ekrany powinny działać na różnych rozmiarach urządzeń, uwzględniając klawiaturę, obszary bezpieczne oraz czytelne elementy dotykowe.                                                                                                                                                                 |
| NF03 | Uwierzytelnianie   | Hasła są przechowywane wyłącznie w postaci bezpiecznych skrótów. API korzysta z serwerowych sesji uwierzytelnianych losowymi tokenami sesyjnymi (opaque bearer tokens) przechowywanymi w bazie jako skróty SHA-256, z limitem 30 dni ważności, 7 dni nieaktywności i natychmiastowym unieważnianiem. |
| NF04 | Autoryzacja        | Każdy chroniony endpoint weryfikuje uprawnienia oraz dostęp do konkretnego zasobu. Ukrycie przycisku w aplikacji nie zastępuje kontroli po stronie API.                                                                                                                                              |
| NF05 | Ochrona danych     | Dane członków, w tym osób niepełnoletnich i informacje o ważności badań, są ograniczone do niezbędnego zakresu. Należy ustalić zasady dostępu, retencji, archiwizacji i podstawę przetwarzania przed użyciem rzeczywistych danych.                                                                   |
| NF06 | Spójność           | Operacje zmieniające stan sprzętu, jego historię lub wynik inwentaryzacji wykorzystują transakcje oraz ograniczenia integralności bazy.                                                                                                                                                              |
| NF07 | Wydajność          | Listy mogą być filtrowane, sortowane i stronicowane po stronie backendu. Zakres odpowiedzi jest ograniczony do danych potrzebnych danemu ekranowi.                                                                                                                                                   |
| NF08 | Odporność na błędy | Aplikacja obsługuje brak połączenia, brak danych, wygasłe sesje i nieudane operacje. Nie potwierdza zapisu, dopóki API go nie zatwierdzi.                                                                                                                                                            |
| NF09 | Raporty            | Dokumenty PDF są czytelne, zawierają zakres danych i datę wygenerowania oraz poprawnie wyświetlają polskie znaki.                                                                                                                                                                                    |
| NF10 | Utrzymanie         | Kod jest podzielony na moduły domenowe; zmiany schematu bazy są realizowane za pomocą migracji.                                                                                                                                                                                                      |
| NF11 | Testowalność       | Reguły biznesowe, uprawnienia i krytyczne procesy zapisu podlegają automatycznym testom.                                                                                                                                                                                                             |
| NF12 | Komunikacja        | Środowisko produkcyjne korzysta z HTTPS; dane uwierzytelniające nie są umieszczane w publicznej konfiguracji aplikacji.                                                                                                                                                                              |
| NF13 | Odtwarzanie danych | Baza danych powinna podlegać regularnym kopiom zapasowym; przed wdrożeniem produkcyjnym należy zweryfikować możliwość ich odtworzenia.                                                                                                                                                               |

## 9. Technologie

### 9.1. Backend

- NestJS i TypeScript,
- REST API z prefiksem `/api/v1` oraz dokumentacja OpenAPI/Swagger,
- RFC 9457 (Problem Details for HTTP APIs) do standaryzacji błędów,
- PostgreSQL jako relacyjna baza danych,
- TypeORM do mapowania encji, zapytań, migracji i transakcji,
- `class-validator` i `class-transformer` do walidacji kontraktów wejściowych,
- haszowanie haseł Argon2id oraz stanowe sesje z losowymi tokenami (opaque bearer tokens, skrót SHA-256 w PostgreSQL),
- biblioteka generowania PDF, wybrana na etapie implementacji raportów,
- Vitest i Supertest do testów backendu.

Strapi nie stanowi części architektury. Backend odpowiada za reguły biznesowe, autoryzację, dostęp do danych, agregację statystyk i generowanie raportów.

### 9.2. Aplikacja mobilna

- React Native, Expo i TypeScript,
- Expo Router do nawigacji opartej na strukturze plików (`src/app/`),
- Fetch API i wspólny klient HTTP obsługujący błędy RFC 9457,
- Expo SecureStore do bezpiecznego przechowywania tokena sesyjnego,
- współdzielone pakiety `@igneris/contracts` oraz `@igneris/shared`.

Biblioteki planowane dla modułów biznesowych:

- Expo Camera do skanowania kodów QR,
- Expo FileSystem i Expo Sharing do pobierania i udostępniania raportów,
- React Native Maps w przypadku realizacji modułu zdarzeń.

Pozostałe biblioteki UI zostaną dobrane podczas implementacji. Aplikacja nie łączy się bezpośrednio z bazą danych.

### 9.3. Środowisko i repozytorium

- Node.js 24 LTS i pnpm workspaces w monorepo,
- Docker Compose do lokalnego uruchamiania backendu i PostgreSQL 18 oraz opcjonalnego Adminera,
- Docker Compose Watch do obserwowania zmian w kodzie backendu,
- Expo uruchamiane lokalnie poza Dockerem; testy na fizycznym urządzeniu lub emulatorze,
- Prettier do formatowania kodu,
- Git do kontroli wersji oraz lokalne skrypty kompilacji, testów i kontroli typów.

Redis nie jest wymagany w MVP. Może zostać dodany, gdy pojawi się uzasadniona potrzeba kolejek, cache lub dodatkowych mechanizmów sesji. Dystrybucja mobilna jest niezależna od wdrożenia backendu; może korzystać z Expo EAS Build. Dokładne wersje bibliotek będą ustalone w plikach pakietów i lockfile.

## 10. Architektura systemu

System wykorzystuje modularny monolit. Backend jest jedną aplikacją NestJS podzieloną na moduły odpowiadające za poszczególne obszary domenowe. Moduły udostępniają określone operacje i nie powinny modyfikować cudzych danych z pominięciem reguł biznesowych.

```mermaid
flowchart TD
    Mobile["Aplikacja mobilna — React Native / Expo"]
    Web["Panel WWW — opcjonalny"]
    API["NestJS — REST API"]
    Modules["Moduły domenowe i kontrola dostępu"]
    DB[("PostgreSQL")]
    Mobile -->|HTTPS / Bearer| API
    Web -.->|HTTPS / Bearer| API
    API --> Modules
    Modules -->|TypeORM| DB
```

### 10.1. Struktura repozytorium

```text
igneris/
├── apps/
│   ├── server/                 # API NestJS
│   └── mobile/                 # Aplikacja Expo
├── packages/
│   ├── contracts/              # Typy i kontrakty API
│   └── shared/                 # Wspólne typy, stałe i funkcje
├── docs/                       # SRS, decyzje architektoniczne, testy
├── README.md
├── .env.example
├── compose.yml                 # PostgreSQL
├── compose.dev.yml             # Backend i Compose Watch
├── compose.tools.yml           # Opcjonalny Adminer
├── tsconfig.packages.json      # Konfiguracja TypeScript pakietów
├── package.json
├── pnpm-lock.yaml
└── pnpm-workspace.yaml
```

Pakiety współdzielone nie zawierają encji TypeORM, serwisów NestJS ani kodu zależnego od środowiska serwerowego. Kontrakty używane przez aplikację mobilną muszą być zgodne z jej środowiskiem wykonawczym. Ewentualny `apps/panel/` zostanie dodany dopiero w przyszłości.

### 10.2. Moduły backendu

Poniższy diagram przedstawia planowaną strukturę po wdrożeniu modułów biznesowych. Fundament zawiera już konfigurację, obsługę HTTP, dostęp do bazy i endpoint diagnostyczny w `AppController` oraz `AppService`.

```text
apps/server/src/
├── modules/
│   ├── authentication/
│   ├── users/
│   ├── departments/
│   ├── members/
│   ├── qualifications/
│   ├── equipment/
│   ├── vehicles/
│   ├── inventories/
│   ├── incidents/              # Zakres uzupełniający
│   ├── meetings/               # Zakres uzupełniający
│   ├── reports/
│   ├── dashboard/
│   └── audit/
├── common/
├── config/
├── database/
│   └── migrations/
├── app.controller.ts
├── app.service.ts
├── app.module.ts
└── main.ts
```

`equipment` obejmuje historię sprzętu, kody QR i wyposażenie osobiste. `meetings` obejmuje spotkania, ćwiczenia i obecności. `dashboard` odpowiada za agregacje i alerty. Nie tworzy się osobnych modułów backendowych dla każdej karty lub ekranu aplikacji.

Wewnątrz modułów kontrolery obsługują komunikację HTTP, serwisy realizują operacje i reguły biznesowe, DTO definiują kontrakty wejścia i wyjścia, a encje i repozytoria odpowiadają za trwałość danych. Podział na dodatkowe warstwy jest wprowadzany wyłącznie wtedy, gdy uzasadnia go złożoność modułu.

### 10.3. Struktura aplikacji mobilnej

Aktualna struktura aplikacji mobilnej (po wdrożeniu uwierzytelniania `IGN-T02-G`):

```text
apps/mobile/
├── assets/
└── src/
    ├── app/                    # Trasy Expo Router: _layout.tsx, (auth)/, (protected)/
    ├── components/ui/          # Współdzielone komponenty UI
    ├── lib/api/                # Klient HTTP (Fetch API) i błędy RFC 9457
    ├── modules/
    │   ├── auth/               # Sesje (SecureStore + Context), API i walidacja auth
    │   └── users/              # Administracja kontami (ADMIN)
    └── theme/                  # Podstawowa stylistyka aplikacji
```

Expo Router automatycznie tworzy trasy na podstawie plików w `src/app/` i rozdziela grupy `(auth)` oraz `(protected)` przy użyciu `Stack.Protected`. Logika funkcjonalności, klient API, zarządzanie sesją i współdzielone komponenty znajdują się poza `src/app/`.

Wspólny klient API korzysta z `fetch`, adresu serwera ze zmiennej środowiskowej `EXPO_PUBLIC_API_URL` (z wymogiem HTTPS w środowisku produkcyjnym) i prefiksu z pakietu `@igneris/shared`. Obsługuje metody `GET`/`POST`/`PATCH`, odpowiedzi `204`, nagłówek `Authorization: Bearer` dla stanowych sesji (opaque bearer tokens w `expo-secure-store`) oraz błędy RFC 9457. Aplikacja mobilna wykonuje walidację na potrzeby UX, ale ostateczna walidacja i autoryzacja odbywają się na serwerze.

## 11. API

API korzysta z JSON, kodów statusu HTTP i wersjonowanej ścieżki bazowej `/api/v1`.

Fundament udostępnia endpoint diagnostyczny `GET /api/v1/health`, który wykonuje zapytanie `SELECT 1` do PostgreSQL. Przy dostępnej bazie zwraca HTTP 200 i `{"status":"ok"}`, a w razie błędu połączenia zgłasza HTTP 503. Dokumentacja Swagger jest dostępna w środowisku developerskim pod `/docs`, a dokument OpenAPI w formacie JSON pod `/docs-json`.

Poniższe endpointy biznesowe są propozycją kontraktu, nie wykazem już zaimplementowanych tras. Szczegóły zostaną dopracowane podczas przygotowania SRS i implementacji.

| Metoda     | Endpoint                         | Przeznaczenie                                     |
| ---------- | -------------------------------- | ------------------------------------------------- |
| POST       | `/auth/register`                 | Rejestracja nowego konta                          |
| POST       | `/auth/verify-email`             | Potwierdzenie adresu e-mail kodem                 |
| POST       | `/auth/resend-verification-code` | Ponowne wysłanie kodu weryfikacyjnego             |
| POST       | `/auth/login`                    | Rozpoczęcie stanowej sesji                        |
| POST       | `/auth/logout`                   | Zakończenie bieżącej sesji                        |
| GET        | `/auth/me`                       | Dane zalogowanego użytkownika                     |
| POST       | `/auth/forgot-password`          | Wysłanie kodu resetowania hasła                   |
| POST       | `/auth/reset-password`           | Reset hasła jednorazowym kodem                    |
| POST       | `/auth/change-password`          | Zmiana hasła zalogowanego użytkownika             |
| GET        | `/users`                         | Lista kont jednostki (ADMIN)                      |
| GET        | `/users/pending`                 | Lista potwierdzonych zgłoszeń (ADMIN)             |
| POST       | `/users/:id/{approve,reject}`    | Akceptacja lub odrzucenie zgłoszenia (ADMIN)      |
| POST       | `/users/:id/{block,unblock}`     | Blokada lub odblokowanie konta (ADMIN)            |
| PATCH      | `/users/:id/role`                | Zmiana roli konta (ADMIN)                         |
| GET        | `/departments/current`           | Dane bieżącej jednostki                           |
| GET, POST  | `/members`                       | Lista i tworzenie członków                        |
| GET, PATCH | `/members/:id`                   | Szczegóły i aktualizacja członka                  |
| GET        | `/qualifications`                | Lista terminów z filtrami                         |
| GET, POST  | `/members/:id/qualifications`    | Terminy członka i dodawanie wpisów                |
| PATCH      | `/qualifications/:id`            | Aktualizacja wpisu                                |
| POST       | `/qualifications/:id/renew`      | Odnowienie z zachowaniem historii                 |
| GET, POST  | `/equipment`                     | Lista i dodawanie sprzętu                         |
| GET, PATCH | `/equipment/:id`                 | Karta i aktualizacja danych sprzętu               |
| GET        | `/equipment/qr/:code`            | Wyszukanie sprzętu na podstawie QR                |
| GET, POST  | `/equipment/:id/history`         | Historia oraz zapis zdarzenia dotyczącego sprzętu |
| GET, POST  | `/vehicles`                      | Lista i dodawanie pojazdów                        |
| GET, PATCH | `/vehicles/:id`                  | Szczegóły i aktualizacja pojazdu                  |
| GET, POST  | `/vehicles/:id/compartments`     | Skrytki pojazdu                                   |
| GET, PUT   | `/vehicles/:id/requirements`     | Wymagane wyposażenie pojazdu                      |
| PUT        | `/equipment/:id/assignment`      | Zmiana przypisania sprzętu                        |
| GET, POST  | `/vehicles/:id/inventories`      | Historia i rozpoczęcie inwentaryzacji             |
| GET        | `/inventories/:id`               | Szczegóły inwentaryzacji                          |
| PATCH      | `/inventories/:id/items/:itemId` | Zapis wyniku sprawdzenia pozycji                  |
| POST       | `/inventories/:id/complete`      | Zatwierdzenie inwentaryzacji                      |
| POST       | `/reports/pdf`                   | Wygenerowanie i zwrócenie raportu PDF             |
| GET        | `/dashboard`                     | Statystyki i alerty                               |
| GET        | `/audit-logs`                    | Dostęp do dziennika audytowego                    |
| GET, POST  | `/incidents`                     | Historia i dodawanie wyjazdów (uzupełniający)     |
| GET, PATCH | `/incidents/:id`                 | Szczegóły zdarzenia (uzupełniający)               |
| GET, POST  | `/meetings`                      | Lista i tworzenie spotkań (uzupełniający)         |
| GET, PATCH | `/meetings/:id`                  | Szczegóły spotkania (uzupełniający)               |
| GET, PUT   | `/meetings/:id/attendance`       | Lista i zapis obecności (uzupełniający)           |
| GET        | `/members/:id/equipment`         | Wyposażenie osobiste (uzupełniający)              |

Chronione endpointy wymagają nagłówka:

```http
Authorization: Bearer <session_token>
```

Przykładowe filtrowanie:

```http
GET /api/v1/qualifications?status=EXPIRING&page=1&limit=20
GET /api/v1/equipment?status=DAMAGED&page=1&limit=20
```

Kontrakty API wykorzystują jawnie zdefiniowane DTO. Poprawne odpowiedzi zwracają bezpośrednio dane zasobu i odpowiedni status HTTP, bez dodatkowego opakowania `data`, pola `success` ani powielania kodu HTTP w treści. Operacje bez treści mogą zwracać HTTP 204. Odpowiedź raportu PDF będzie korzystać z typu `application/pdf`.

Odpowiedzi błędne wykorzystują RFC 9457 oraz typ MIME `application/problem+json`. Szczegóły błędów nie mogą ujawniać sekretów, szczegółów implementacyjnych ani istnienia niedostępnych zasobów. Mechanizm opisano w sekcji 15.

## 12. Model danych

Model relacyjny wykorzystuje pojedyncze identyfikatory `id` typu UUID. Nie stosuje dodatkowego `documentId` charakterystycznego dla Strapi. Poniższe encje i pola przedstawiają model koncepcyjny, a nie gotowy schemat migracji.

### 12.1. Encje podstawowe

| Encja                         | Odpowiedzialność                             | Przykładowe pola (poza `id`)                                                                                                                    |
| ----------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `Department`                  | Jednostka OSP                                | `name`, `address`                                                                                                                               |
| `User`                        | Konto aplikacyjne                            | `departmentId`, `memberId` (opcjonalne), `email`, `passwordHash`, `role`, `status`                                                              |
| `Session`                     | Stanowa sesja użytkownika                    | `userId`, `tokenHash`, `lastActivityAt`, `expiresAt`, `revokedAt`                                                                               |
| `Member`                      | Profil członka jednostki                     | `departmentId`, `firstName`, `lastName`, `birthDate`, `joinedAt`, `membershipType`, `function`, `status`                                        |
| `MemberGroup`                 | Grupa organizacyjna                          | `departmentId`, `name`                                                                                                                          |
| `GroupMembership`             | Przynależność członka do grupy               | `groupId`, `memberId`                                                                                                                           |
| `GroupSupervisor`             | Zakres dostępu opiekuna                      | `groupId`, `userId`                                                                                                                             |
| `Qualification`               | Badanie, szkolenie lub uprawnienie           | `memberId`, `type`, `name`, `issuedAt`, `validUntil`, `supersedesId` (opcjonalne)                                                               |
| `Equipment`                   | Ewidencjonowany element wyposażenia          | `departmentId`, `name`, `category`, `qrCode`, `technicalStatus`                                                                                 |
| `EquipmentAssignment`         | Aktualna lokalizacja lub przypisanie sprzętu | `equipmentId`, `vehicleId`, `compartmentId`, `memberId`, `locationDescription` (zależnie od rodzaju przypisania)                                |
| `EquipmentHistory`            | Zdarzenie z historii technicznej             | `equipmentId`, `type`, `occurredAt`, `recordedByUserId`, `responsibleMemberId` (opcjonalne), `conditionBefore`, `conditionAfter`, `description` |
| `Vehicle`                     | Pojazd jednostki                             | `departmentId`, `name`, `registrationNumber`                                                                                                    |
| `VehicleCompartment`          | Skrytka pojazdu                              | `vehicleId`, `name`                                                                                                                             |
| `VehicleEquipmentRequirement` | Oczekiwany element wyposażenia pojazdu       | `vehicleId`, `equipmentId`, `compartmentId` (opcjonalne)                                                                                        |
| `VehicleInventory`            | Kontrola pojazdu                             | `vehicleId`, `status`, `checkedByUserId`, `startedAt`, `completedAt`, `notes`                                                                   |
| `VehicleInventoryItem`        | Wynik kontroli pojedynczej pozycji           | `inventoryId`, `equipmentId`, `equipmentNameSnapshot`, `compartmentNameSnapshot`, `presenceStatus`, `observedCondition`, `notes`                |
| `AuditLog`                    | Zapis istotnej operacji w systemie           | `departmentId`, `actorUserId`, `action`, `resourceType`, `resourceId`, `occurredAt`                                                             |

### 12.2. Encje uzupełniające

| Encja                          | Odpowiedzialność                                      | Przykładowe pola (poza `id`)                                                                               |
| ------------------------------ | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `Incident`                     | Wyjazd lub zdarzenie                                  | `departmentId`, `occurredAt`, `type`, `address`, `description`, `latitude`, `longitude`, `createdByUserId` |
| `Meeting`                      | Zbiórka lub ćwiczenia                                 | `departmentId`, `title`, `type`, `scheduledAt`, `leaderMemberId`, `createdByUserId`                        |
| `Attendance`                   | Obecność członka na spotkaniu                         | `meetingId`, `memberId`, `status`, `updatedByUserId`                                                       |
| `PersonalEquipmentRequirement` | Wymagany lub opcjonalny rodzaj wyposażenia osobistego | `departmentId`, `name`, `category`, `required`                                                             |
| `EquipmentLoan`                | Wypożyczenie elementu członkowi                       | `equipmentId`, `memberId`, `loanedAt`, `returnedAt`                                                        |

Po wdrożeniu modułów uzupełniających `EquipmentHistory` może zawierać opcjonalne powiązanie z `Incident` lub `Meeting`. Model wyposażenia osobistego wymaga także powiązania sprzętu z odpowiednim rodzajem wymaganego wyposażenia. Encje `Report`, `Locker` i `Activity` nie są wymagane w podstawowej wersji systemu: raporty są generowane na żądanie, przypisania osobiste stanowią część ewidencji sprzętu, a punktacja aktywności została usunięta.

### 12.3. Główne relacje

```mermaid
erDiagram
    DEPARTMENT ||--o{ USER : posiada
    DEPARTMENT ||--o{ MEMBER : ewidencjonuje
    USER o|--o| MEMBER : powiazany_profil
    DEPARTMENT ||--o{ MEMBER_GROUP : organizuje
    MEMBER_GROUP ||--o{ GROUP_MEMBERSHIP : obejmuje
    MEMBER ||--o{ GROUP_MEMBERSHIP : nalezy
    MEMBER_GROUP ||--o{ GROUP_SUPERVISOR : ma
    USER ||--o{ GROUP_SUPERVISOR : nadzoruje
    USER ||--o{ SESSION : posiada
    MEMBER ||--o{ QUALIFICATION : posiada
    DEPARTMENT ||--o{ EQUIPMENT : ewidencjonuje
    DEPARTMENT ||--o{ VEHICLE : posiada
    EQUIPMENT ||--o| EQUIPMENT_ASSIGNMENT : przypisanie
    VEHICLE o|--o{ EQUIPMENT_ASSIGNMENT : lokalizacja
    MEMBER o|--o{ EQUIPMENT_ASSIGNMENT : wyposazenie_osobiste
    EQUIPMENT ||--o{ EQUIPMENT_HISTORY : historia
    VEHICLE ||--o{ VEHICLE_COMPARTMENT : zawiera
    VEHICLE_COMPARTMENT o|--o{ EQUIPMENT_ASSIGNMENT : lokalizacja
    VEHICLE ||--o{ VEHICLE_EQUIPMENT_REQUIREMENT : wymaga
    EQUIPMENT ||--o{ VEHICLE_EQUIPMENT_REQUIREMENT : pozycja
    VEHICLE ||--o{ VEHICLE_INVENTORY : kontrola
    VEHICLE_INVENTORY ||--o{ VEHICLE_INVENTORY_ITEM : wyniki
    EQUIPMENT ||--o{ VEHICLE_INVENTORY_ITEM : sprawdzenie
    DEPARTMENT ||--o{ AUDIT_LOG : audyt
    DEPARTMENT ||--o{ INCIDENT : rejestruje
    DEPARTMENT ||--o{ MEETING : organizuje
    MEETING ||--o{ ATTENDANCE : posiada
    MEMBER ||--o{ ATTENDANCE : uczestniczy
```

Diagram przedstawia najważniejsze relacje; nie uwzględnia wszystkich kluczy obcych, pól audytowych ani szczegółów implementacyjnych wyposażenia osobistego.

### 12.4. Reguły integralności

- Adres e-mail konta jest unikalny po normalizacji; w MVP konto należy do jednej jednostki.
- Powiązanie konta z profilem członka, jeżeli istnieje, jest unikalne i dotyczy tej samej jednostki.
- Kod QR sprzętu jest unikalny w systemie.
- Sprzęt posiada najwyżej jedno aktualne przypisanie; skrytka musi należeć do wskazanego pojazdu.
- Wymagane wyposażenie pojazdu jest niezależne od aktualnego przypisania sprzętu. Dany element nie występuje wielokrotnie na liście wymaganego wyposażenia tego samego pojazdu.
- Data ważności kwalifikacji nie może poprzedzać daty jej uzyskania.
- Pozycje inwentaryzacji są unikalne w ramach kontroli, a jej zakończenie nie powoduje duplikowania historii.
- Dane zakończonych inwentaryzacji i historii sprzętu nie są kasowane kaskadowo przy zwykłej dezaktywacji zasobu.
- W module obecności para `meetingId` i `memberId` jest unikalna.
- Powiązania między zasobami muszą dotyczyć tej samej jednostki.

Ograniczenia unikalności i relacji są egzekwowane na poziomie bazy danych, a dodatkowe reguły biznesowe w serwisach backendu. Daty zdarzeń i audytu przechowuje się z uwzględnieniem strefy czasowej, a daty kalendarzowe (np. ważności badań) jako daty bez czasu. Dla MVP obowiązuje interpretacja terminów w strefie `Europe/Warsaw`.

## 13. Nawigacja i interfejs użytkownika

Proponowana dolna nawigacja aplikacji:

| Zakładka   | Zawartość                                                            |
| ---------- | -------------------------------------------------------------------- |
| Start      | Panel główny, statystyki i alerty                                    |
| Członkowie | Ewidencja członków, profile i terminy; dla członka własny profil     |
| Sprzęt     | Lista sprzętu, skaner QR i historia techniczna                       |
| Pojazdy    | Pojazdy, skrytki i inwentaryzacje                                    |
| Więcej     | Raporty, konto, administracja kontami, a następnie wyjazdy i zbiórki |

Dostęp do zakładek i akcji zależy od roli użytkownika. Skaner QR powinien być dostępny bez konieczności przechodzenia przez kilka ekranów. Formularze wyświetlają błędy walidacji, a operacje zapisu i generowania raportów informują o swoim stanie.

### 13.1. Założenia wizualne

- jasne tło i białe karty z delikatnymi obramowaniami,
- czerwony kolor jako główny akcent,
- czytelne ikony, zaokrąglone elementy i duże obszary dotykowe,
- ograniczona liczba elementów na ekranie,
- spójne komunikaty sukcesu i błędów,
- statusy ważności i stanu sprzętu opisane tekstem, nie tylko kolorem.

Kolorystyka zachowana z pierwotnego projektu:

| Element            | Kolor     |
| ------------------ | --------- |
| Tło aplikacji      | `#EEF0FA` |
| Tekst główny       | `#26313D` |
| Tekst pomocniczy   | `#7A8491` |
| Kolor główny       | `#B8001D` |
| Kolor akcentu      | `#D90822` |
| Tło kart           | `#FFFFFF` |
| Obramowanie kart   | `#E3E7EF` |
| Delikatny czerwony | `#F8DDE1` |

Kontrast poszczególnych kombinacji kolorów należy zweryfikować podczas projektowania ekranów.

## 14. Przykładowe scenariusze użycia

### 14.1. Kontrola ważności badań i szkoleń

1. Administrator otwiera listę terminów.
2. Wybiera filtr zbliżających się lub przeterminowanych terminów.
3. System zwraca wpisy odpowiadające filtrowi i uprawnieniom użytkownika.
4. Administrator otwiera profil członka i rejestruje odnowienie kwalifikacji.
5. System zachowuje poprzedni wpis oraz ponownie oblicza aktualny status.

### 14.2. Identyfikacja i aktualizacja stanu sprzętu

1. Administrator uruchamia skaner QR w aplikacji mobilnej.
2. Skanuje kod umieszczony na sprzęcie.
3. Backend weryfikuje dostęp do zasobu, a aplikacja prezentuje kartę i historię sprzętu.
4. Administrator rejestruje użycie lub kontrolę, określa stan po użyciu oraz dodaje notatkę.
5. Backend zapisuje historię i aktualny stan w jednej transakcji.
6. Aplikacja wyświetla potwierdzenie oraz zaktualizowaną kartę.

### 14.3. Inwentaryzacja pojazdu

1. Administrator wybiera pojazd i rozpoczyna nową kontrolę.
2. System tworzy listę kontrolną na podstawie wymaganego wyposażenia.
3. Administrator weryfikuje pozycje, ręcznie lub za pomocą kodów QR.
4. Oznacza obecność sprzętu i stwierdzony stan techniczny.
5. Po sprawdzeniu wszystkich pozycji zatwierdza kontrolę.
6. Backend zapisuje wynik, ewentualne zmiany stanu oraz historię i zwraca podsumowanie braków i usterek.
7. Administrator może wygenerować raport PDF.

### 14.4. Generowanie raportu PDF

1. Uprawniony użytkownik otwiera moduł raportów.
2. Wybiera rodzaj raportu oraz wymagany zakres, np. konkretną inwentaryzację.
3. Backend sprawdza uprawnienia, pobiera dane i generuje dokument PDF.
4. Użytkownik może zapisać lub udostępnić dokument z poziomu telefonu.

### 14.5. Dostęp członka do własnych terminów

1. Członek loguje się do aplikacji.
2. Otwiera swój profil i listę badań, szkoleń oraz uprawnień.
3. System prezentuje wyłącznie jego wpisy i wyliczone statusy ważności.
4. Próba pobrania terminów innego członka bez odpowiedniego uprawnienia zostaje odrzucona przez API.

### 14.6. Zapis obecności na zbiórce (zakres uzupełniający)

1. Opiekun tworzy spotkanie dla grupy pozostającej w jego zakresie organizacyjnym.
2. Wybiera uczestników i oznacza ich obecność.
3. Backend sprawdza zakres dostępu, zapisuje listę i zapobiega duplikatom.
4. Aplikacja wyświetla podsumowanie frekwencji bez naliczania punktów lub tworzenia rankingu.

## 15. Obsługa błędów

System wykorzystuje [RFC 9457 - Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457.html). Globalny filtr wyjątków NestJS przekształca błędy na przewidywalną strukturę, a globalny `ValidationPipe` sprawdza poprawność danych wejściowych i odrzuca niedozwolone pola.

Przykład odpowiedzi HTTP 400 (`Content-Type: application/problem+json`):

```json
{
	"type": "urn:igneris:problem:validation-error",
	"title": "Błąd walidacji",
	"status": 400,
	"detail": "Nieprawidłowe dane wejściowe.",
	"code": "VALIDATION_ERROR",
	"fieldErrors": {
		"email": ["Nieprawidłowy adres e-mail."]
	}
}
```

Pola `type`, `title`, `status`, `detail` oraz opcjonalne `instance` należą do standardu. Pola `code` i `fieldErrors` są rozszerzeniami kontraktu Igneris. Standardowe błędy HTTP używają typu `about:blank`, a problemy specyficzne dla systemu mają stabilne identyfikatory `urn:igneris:problem:...`.

Kontrakt `ApiProblemDetails` jest współdzielony przez backend i aplikację mobilną w pakiecie `@igneris/contracts`. Klient rozpoznaje problemy bez analizowania tekstu komunikatu i obsługuje również sytuacje, gdy nie można połączyć się z serwerem.

System powinien obsługiwać m.in. niepoprawne dane logowania, wygasłe sesje, brak uprawnień, brak połączenia, nieznane kody QR, brak danych oraz konflikty wynikające z równoczesnej modyfikacji danych. Błędy są mapowane na komunikaty zrozumiałe dla użytkownika, np.:

- `Nie udało się połączyć z serwerem.`
- `Nie masz uprawnień do wykonania tej operacji.`
- `Nie znaleziono sprzętu dla zeskanowanego kodu QR.`
- `Sprawdź wszystkie pozycje przed zakończeniem inwentaryzacji.`
- `Inwentaryzacja została już zakończona.`
- `Nie udało się wygenerować raportu PDF.`

Brak internetu nie uruchamia lokalnej kolejki zapisów ani automatycznej synchronizacji offline. Aplikacja informuje o braku możliwości wykonania operacji i pozwala bezpiecznie ponowić zapytanie. Ponowienie operacji krytycznej, w szczególności zatwierdzenia inwentaryzacji, nie może tworzyć duplikatów.

## 16. Testowanie

### 16.1. Testy backendu

Fundament jest weryfikowany testami jednostkowymi konfiguracji środowiska, obsługi błędów walidacji i dostępności bazy oraz testami E2E odpowiedzi HTTP, w tym typu `application/problem+json` i nieujawniania szczegółów nieoczekiwanych wyjątków.

Planowane testy modułów biznesowych:

- testy jednostkowe obliczania statusów terminów i dat granicznych,
- testy jednostkowe reguł zmiany stanu oraz przypisania sprzętu,
- testy integracyjne zapisu sprzętu, historii i inwentaryzacji z PostgreSQL,
- weryfikacja wycofania transakcji po błędzie zapisu,
- testy integralności, unikalności i ponowienia zatwierdzenia kontroli,
- testy zachowania historycznych pozycji inwentaryzacji po zmianie wyposażenia pojazdu,
- testy E2E logowania, odnawiania i unieważniania sesji oraz dostępu do chronionych endpointów,
- testy generowania raportów, ich typu odpowiedzi i zawartości.

### 16.2. Testy bezpieczeństwa

- poprawne i niepoprawne dane logowania, nieaktywne konto oraz wygasły token,
- odmowa wykonania operacji administracyjnych przez członka,
- odmowa dostępu do cudzego profilu i terminów przez nieuprawnionego użytkownika,
- odmowa dostępu opiekuna poza powierzonymi grupami,
- brak możliwości obejścia ograniczenia jednostki przez podmianę identyfikatora,
- ochrona danych osobowych w odpowiedziach API i raportach,
- brak możliwości zmiany stanu sprzętu z pominięciem zapisu historii,
- brak możliwości modyfikowania dziennika audytowego przez publiczne API.

### 16.3. Testy aplikacji mobilnej

Fundament aplikacji obejmuje kontrolę typów, sprawdzenie bundlowania Androida i iOS oraz ręczną weryfikację komunikacji z API i obsługi niedostępności serwera.

Planowane testy modułów biznesowych:

- logowanie, wylogowanie i obsługa wygasłej sesji,
- nawigacja oraz formularze na różnych rozmiarach ekranów,
- poprawne wyświetlanie stanów ładowania, błędów i pustych list,
- skanowanie prawidłowych i nieprawidłowych kodów QR oraz odmowa dostępu do kamery,
- przeprowadzenie pełnej inwentaryzacji na urządzeniu mobilnym,
- pobranie i udostępnienie raportu PDF,
- obsługa utraty połączenia podczas odczytu i zapisu,
- czytelność statusów, komunikatów i kontrastu interfejsu.

Dla modułów uzupełniających należy dodatkowo przetestować zapis obecności bez duplikatów, mapę zdarzeń bez współrzędnych oraz reguły przypisania i wypożyczania wyposażenia osobistego.

### 16.4. Kryterium ukończenia MVP

MVP można uznać za ukończone, gdy wszystkie wymagania podstawowe F01-F20 są zrealizowane, krytyczne procesy przechodzą testy, API egzekwuje uprawnienia, a aplikacja mobilna umożliwia administratorowi wykonanie podstawowych scenariuszy bez osobnego panelu WWW. Demonstracja projektu wykorzystuje dane testowe zamiast rzeczywistych danych członków jednostki.

## 17. Plan realizacji

| ID      | Etap                   | Zakres                                                                         |
| ------- | ---------------------- | ------------------------------------------------------------------------------ |
| IGN-T01 | Fundament projektu     | Monorepo, NestJS, Expo, PostgreSQL, środowisko, kontrakty, REST API i RFC 9457 |
| IGN-T02 | Uwierzytelnianie       | Konta, sesje, role, autoryzacja i podstawowe testy bezpieczeństwa              |
| IGN-T03 | Jednostka i członkowie | Model jednostki, profile, grupy organizacyjne i zakresy dostępu                |
| IGN-T04 | Kwalifikacje           | Badania, szkolenia, uprawnienia, terminy i filtry                              |
| IGN-T05 | Ewidencja sprzętu      | Model sprzętu, identyfikatory, statusy i karta sprzętu                         |
| IGN-T06 | Historia sprzętu i QR  | Rejestrowanie zdarzeń, transakcje, skaner w aplikacji mobilnej                 |
| IGN-T07 | Pojazdy                | Ewidencja, skrytki, przypisania i wymagane wyposażenie                         |
| IGN-T08 | Inwentaryzacja         | Lista kontrolna, weryfikacja, zatwierdzenie i historia                         |
| IGN-T09 | Raporty PDF            | Raporty terminów, historii sprzętu i inwentaryzacji                            |
| IGN-T10 | Panel główny           | Statystyki, alerty i podsumowania                                              |
| IGN-T11 | Audyt                  | Uzupełnienie rejestrowania operacji i weryfikacja dostępu                      |
| IGN-T12 | Weryfikacja MVP        | Testy integracyjne i E2E, bezpieczeństwo, UX oraz dokumentacja                 |
| IGN-T13 | Wyjazdy                | Rejestr zdarzeń i mapa (uzupełniający)                                         |
| IGN-T14 | Zbiórki i obecności    | Spotkania, ćwiczenia i raport obecności (uzupełniający)                        |
| IGN-T15 | Wyposażenie osobiste   | Przypisania, wypożyczenia, braki i raporty (uzupełniający)                     |

Aplikacja mobilna jest rozwijana modułowo wraz z API. Mechanizmy bezpieczeństwa, migracje, testy i podstawowy zapis audytowy powstają od początku, a nie dopiero podczas końcowego etapu weryfikacji. Przed implementacją należy opracować szczegółowe SRS i kryteria akceptacji dla poszczególnych zadań.

## 18. Uruchomienie projektu

Polecenia wykonuje się z głównego katalogu repozytorium. Przykłady przygotowano dla PowerShell.

### 18.1. Wymagania

- Node.js 24 LTS (zgodnie z `engines` w `package.json`) i pnpm,
- Docker z Docker Compose,
- urządzenie mobilne lub emulator; lokalny symulator iOS wymaga macOS.

### 18.2. Konfiguracja środowiska

Przy pierwszym uruchomieniu utwórz pliki `.env` na podstawie odpowiednich plików `.env.example`, jeśli jeszcze nie istnieją:

```powershell
Copy-Item .env.example .env
Copy-Item apps/server/.env.example apps/server/.env
Copy-Item apps/mobile/.env.example apps/mobile/.env
```

Konfiguracja backendu uruchamianego lokalnie musi odpowiadać danym dostępowym PostgreSQL w głównym pliku `.env`. W kontenerze backend korzysta z adresu usługi `database`, a lokalnie z adresu `localhost`.

Instalacja zależności:

```bash
pnpm install
pnpm build:packages
```

### 18.3. Backend i baza danych

```bash
pnpm docker:up
```

Przy pierwszym uruchomieniu lub po zmianach wymagających przebudowania obrazu:

```bash
pnpm docker:build
```

Dodatkowe polecenia:

| Polecenie            | Przeznaczenie                    |
| -------------------- | -------------------------------- |
| `pnpm docker:watch`  | Obserwowanie zmian w kodzie      |
| `pnpm docker:ps`     | Status kontenerów                |
| `pnpm docker:logs`   | Logi kontenerów                  |
| `pnpm docker:config` | Weryfikacja konfiguracji Compose |
| `pnpm docker:down`   | Zatrzymanie środowiska           |
| `pnpm db:status`     | Sprawdzenie statusu migracji     |
| `pnpm db:migrate`    | Wykonanie migracji               |
| `pnpm db:revert`     | Cofnięcie ostatniej migracji     |

Migracje wykonuje się świadomie przed rozpoczęciem korzystania z funkcjonalności wymagających danego schematu. Automatyczna synchronizacja schematu TypeORM jest wyłączona.

Domyślne adresy lokalne:

| Usługa      | Adres                                 |
| ----------- | ------------------------------------- |
| API         | `http://localhost:3000/api/v1`        |
| Healthcheck | `http://localhost:3000/api/v1/health` |
| Swagger     | `http://localhost:3000/docs`          |
| Adminer     | `http://localhost:8080`               |

Swagger jest udostępniany w środowisku developerskim.

### 18.4. Aplikacja mobilna

Expo uruchamia się lokalnie w osobnym terminalu:

```bash
pnpm dev:mobile
```

Przykładowa publiczna zmienna środowiskowa w `apps/mobile/.env`:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.100:3000
```

Adres należy zastąpić adresem dostępnego serwera. Nie dopisuje się `/api/v1`, ponieważ klient API wykorzystuje wspólną stałą `API_PREFIX`.

| Środowisko testowe                  | Przykładowy adres API                                          |
| ----------------------------------- | -------------------------------------------------------------- |
| Fizyczny telefon                    | `http://192.168.1.100:3000` (adres komputera w sieci lokalnej) |
| Standardowy emulator Android Studio | `http://10.0.2.2:3000`                                         |
| Expo Web lub lokalny symulator iOS  | `http://localhost:3000`                                        |

Na fizycznym telefonie `localhost` oznacza telefon, a nie komputer z backendem. W produkcji API powinno korzystać z HTTPS.

Dane dostępowe bazy, przyszłe sekrety tokenów i pozostałe wartości poufne znajdują się wyłącznie w konfiguracji backendu. Do repozytorium trafiają przykładowe pliki `.env.example` bez rzeczywistych sekretów. Mechanizm inicjalizacji administratora zostanie opisany po implementacji uwierzytelniania.

### 18.5. Weryfikacja techniczna

```bash
pnpm format:check
pnpm build:packages
pnpm typecheck:packages
pnpm build:server
pnpm test:server
pnpm --filter ./apps/server run test:e2e
pnpm --filter ./apps/mobile exec tsc --noEmit
```

Testy E2E wymagają uruchomionej bazy i poprawnej konfiguracji testowanego backendu. Bundlowanie aplikacji można zweryfikować poleceniami:

```bash
pnpm --filter ./apps/mobile exec expo export --platform android --output-dir dist/android
pnpm --filter ./apps/mobile exec expo export --platform ios --output-dir dist/ios
```

Wygenerowane pakiety JavaScript nie są natywnymi buildami APK ani iOS.

### 18.6. Kontrola wersji

Pierwsze wydanie fundamentu jest planowane pod tagiem `v0.1.0` po końcowej weryfikacji. Dalszy rozwój odbywa się na gałęzi `develop` i gałęziach funkcjonalnych `feat/*`, a `master` służy do stabilnych wydań.

## 19. Podsumowanie

Igneris łączy ewidencję członków, kontrolę terminów badań i szkoleń, zarządzanie sprzętem, inwentaryzację pojazdów oraz raportowanie w jednym systemie dostępnym na urządzeniach mobilnych.

Wybór NestJS, PostgreSQL i Expo pozwala skupić się na relacyjnym modelu danych, kontroli dostępu, regułach biznesowych, transakcjach i testach. Ograniczony zakres MVP umożliwia zrealizowanie najważniejszych funkcji w ramach pracy inżynierskiej, bez uzależniania powodzenia projektu od dodatkowego panelu WWW, integracji alarmowych lub funkcji edukacyjnych.
