# Igneris — specyfikacja projektu

## 1. Informacje ogólne

**Nazwa projektu:** Igneris  
**Typ projektu:** aplikacja mobilna  
**Temat pracy inżynierskiej:** aplikacja do zarządzania działalnością operacyjną i organizacyjną jednostki Ochotniczej Straży Pożarnej  
**Grupa docelowa:** jednostki OSP, opiekunowie MDP, członkowie OSP, osoby odpowiedzialne za sprzęt, szkolenia, badania, pojazdy i dokumentację  
**Platforma:** Android oraz iOS  
**Charakter systemu:** aplikacja mobilna współpracująca z zewnętrznym API  

Igneris to aplikacja wspierająca organizację pracy jednostki OSP. System porządkuje informacje o członkach, wyjazdach, zbiórkach, obecnościach, wyposażeniu, badaniach, szkoleniach, sprzęcie na pojazdach oraz dokumentacji. Głównym założeniem aplikacji jest połączenie prostego interfejsu mobilnego z funkcjami, które realnie pomagają w codziennej pracy jednostki.

Projekt powstał jako odpowiedź na problem rozproszonej dokumentacji w jednostkach OSP. W wielu przypadkach informacje są przechowywane w zeszytach, arkuszach kalkulacyjnych, osobnych plikach, komunikatorach lub w pamięci osób funkcyjnych. Igneris ma ograniczyć ten chaos, tworząc jedno miejsce do obsługi najważniejszych procesów operacyjnych i organizacyjnych.

## 2. Kontekst i uzasadnienie projektu

Analiza istniejących rozwiązań dla OSP pokazała, że systemy dostępne na rynku najczęściej koncentrują się na kilku obszarach: ewidencji członków, sprzęcie, dokumentowaniu wyjazdów, alarmowaniu, terminach, raportach oraz cyfryzacji dokumentacji. Wśród analizowanych rozwiązań znalazły się między innymi OSPanel, e-Remiza, RemizaOSP.pl, Remiza360 oraz OSP Pożarnik.

Wnioski z analizy wskazują, że jednostki OSP potrzebują nie tylko prostego rejestru danych, ale kompletnego narzędzia wspierającego gotowość organizacyjną. Szczególnie ważne są funkcje związane z terminami badań i szkoleń, dokumentowaniem użycia sprzętu, kontrolą wyposażenia na pojazdach oraz szybkim dostępem do historii danego elementu wyposażenia.

Najważniejsze problemy, na które odpowiada projekt:

- brak jednego miejsca do kontroli badań, szkoleń i uprawnień,
- trudność w szybkim sprawdzeniu, jaki sprzęt znajduje się na pojeździe,
- brak pełnej historii użycia i stanu sprzętu po działaniach,
- czasochłonne przygotowywanie raportów i zestawień,
- rozproszenie danych o członkach, zbiórkach, wyjazdach i wyposażeniu,
- ryzyko przeoczenia terminów ważnych dla gotowości jednostki.

## 3. Cel projektu

Celem projektu jest stworzenie aplikacji mobilnej, która ułatwia zarządzanie działalnością operacyjną i organizacyjną jednostki OSP. Aplikacja ma wspierać zarówno codzienne czynności administracyjne, jak i szybki dostęp do informacji potrzebnych podczas kontroli, przygotowań do działań oraz bieżącego zarządzania jednostką.

Cele szczegółowe:

- prowadzenie terminarza badań, szkoleń i uprawnień członków,
- tworzenie raportów PDF z wybranych obszarów działania jednostki,
- skanowanie kodów QR przypisanych do sprzętu,
- prezentowanie historii serwisowej, historii użycia oraz stanu sprzętu po użyciu,
- prowadzenie inwentaryzacji sprzętu znajdującego się na wozie,
- uporządkowanie danych o członkach OSP i MDP,
- obsługa zbiórek oraz list obecności,
- przeglądanie historii alarmów i wyjazdów,
- kontrola wyposażenia przypisanego do członków,
- prezentowanie rankingów obecności oraz aktywności,
- udostępnienie materiałów szkoleniowych w jednym miejscu,
- zapewnienie przejrzystego interfejsu mobilnego.

## 4. Zakres funkcjonalny projektu

Zakres projektu został podzielony na funkcje priorytetowe oraz funkcje uzupełniające. Funkcje priorytetowe wynikają bezpośrednio z głównych potrzeb jednostki OSP: kontroli terminów, dokumentowania sprzętu, raportowania oraz inwentaryzacji wyposażenia.

### 4.1. Funkcje priorytetowe

#### Terminarz badań i szkoleń

Moduł terminarza pozwala kontrolować terminy ważności badań lekarskich, szkoleń, uprawnień i innych dokumentów członków jednostki. Dzięki temu osoby odpowiedzialne za organizację mogą szybko sprawdzić, kto posiada aktualne badania, komu kończy się ważność szkolenia oraz które terminy wymagają reakcji.

Zakres funkcji:

- ewidencja badań lekarskich,
- ewidencja szkoleń,
- ewidencja uprawnień,
- data ważności danego dokumentu lub szkolenia,
- status terminu, np. aktualne, kończące się, przeterminowane,
- filtrowanie terminów według członka, typu i daty,
- oznaczanie terminów wymagających odnowienia,
- prezentacja najważniejszych alertów na panelu głównym.

#### Raporty PDF

Moduł raportów PDF umożliwia wygenerowanie czytelnych dokumentów na podstawie danych zgromadzonych w aplikacji. Raporty mogą dotyczyć obecności, aktywności, wyposażenia, inwentaryzacji pojazdu, historii użycia sprzętu lub listy członków.

Zakres funkcji:

- generowanie raportu obecności,
- generowanie raportu aktywności członków,
- generowanie raportu wyposażenia członka,
- generowanie raportu inwentaryzacji sprzętu na wozie,
- generowanie raportu historii sprzętu,
- zapis raportu w formacie PDF,
- możliwość udostępnienia lub pobrania raportu,
- przygotowanie dokumentu w formie czytelnej do archiwizacji.

#### Skanowanie kodów QR sprzętu

Moduł kodów QR pozwala połączyć fizyczny element wyposażenia z jego cyfrową kartą w systemie. Po zeskanowaniu kodu użytkownik może szybko sprawdzić najważniejsze informacje o sprzęcie: nazwę, lokalizację, przypisanie, stan, historię serwisową, historię użycia oraz informację o tym, w jakim stanie sprzęt pozostał po ostatnim użyciu.

Zakres funkcji:

- przypisanie kodu QR do elementu wyposażenia,
- skanowanie kodu QR aparatem telefonu,
- otwarcie karty sprzętu po skanowaniu,
- podgląd historii serwisowej,
- podgląd historii użycia sprzętu,
- informacja, kiedy sprzęt był używany,
- informacja, przy jakim zdarzeniu lub czynności sprzęt był używany,
- informacja, kto używał lub kontrolował sprzęt,
- zapis stanu sprzętu po użyciu,
- oznaczenie sprzętu jako sprawny, wymagający kontroli, uszkodzony lub wycofany.

#### Inwentaryzacja sprzętu na wozie

Moduł inwentaryzacji sprzętu na wozie pozwala sprawdzić, czy pojazd posiada komplet wymaganych elementów wyposażenia. Funkcja jest szczególnie ważna po działaniach, ćwiczeniach lub okresowych kontrolach, gdy trzeba szybko potwierdzić, że sprzęt wrócił na swoje miejsce i jest gotowy do użycia.

Zakres funkcji:

- przypisanie sprzętu do konkretnego pojazdu,
- podział wyposażenia według kategorii lub skrytek,
- lista wymaganego sprzętu na wozie,
- oznaczanie sprzętu jako obecny lub brakujący,
- oznaczanie stanu sprzętu po kontroli,
- wykrywanie braków w wyposażeniu,
- zapis wyniku inwentaryzacji,
- historia poprzednich inwentaryzacji,
- możliwość wygenerowania raportu PDF z kontroli pojazdu.

### 4.2. Pozostałe funkcje aplikacji

Oprócz funkcji priorytetowych aplikacja obejmuje także pozostałe moduły wspierające codzienną organizację jednostki:

- ekran startowy,
- logowanie,
- rejestracja,
- panel główny,
- lista alarmów i wyjazdów,
- szczegóły alarmu z mapą,
- moduł aktywności,
- tworzenie zbiórek,
- edycja listy obecności,
- lista członków,
- profil członka,
- ewidencja wyposażenia i szafek,
- ranking obecności,
- ranking aktywności,
- materiały szkoleniowe,
- dolna nawigacja aplikacji,
- komunikaty sukcesu i błędu.

## 5. Użytkownicy i role

### 5.1. Administrator

Administrator posiada dostęp do pełnej funkcjonalności aplikacji. Może zarządzać członkami, terminami, raportami, sprzętem, pojazdami, zbiórkami, obecnościami i wyposażeniem.

Przykładowe uprawnienia:

- przeglądanie panelu głównego,
- przeglądanie alarmów i wyjazdów,
- tworzenie oraz edycja zbiórek,
- edycja list obecności,
- zarządzanie członkami,
- zarządzanie terminarzem badań i szkoleń,
- zarządzanie wyposażeniem,
- obsługa inwentaryzacji sprzętu na wozie,
- skanowanie kodów QR,
- generowanie raportów PDF,
- przeglądanie rankingów,
- dostęp do materiałów szkoleniowych.

### 5.2. Opiekun

Opiekun korzysta głównie z funkcji organizacyjnych, szczególnie związanych z członkami, zbiórkami, aktywnością i terminami.

Przykładowe uprawnienia:

- tworzenie spotkań,
- edycja obecności,
- przeglądanie członków,
- przeglądanie aktywności,
- przeglądanie rankingów,
- kontrola wybranych terminów,
- podgląd wyposażenia,
- generowanie podstawowych raportów.

### 5.3. Członek

Członek korzysta z aplikacji głównie w celu przeglądania informacji dotyczących siebie, wyjazdów, materiałów, aktywności i przypisanego wyposażenia.

Przykładowe uprawnienia:

- przeglądanie panelu głównego,
- przeglądanie alarmów,
- dostęp do własnego konta,
- podgląd własnych badań, szkoleń i terminów,
- podgląd przypisanego wyposażenia,
- dostęp do materiałów szkoleniowych.

## 6. Moduły aplikacji

### 6.1. Panel główny

Panel główny prezentuje najważniejsze informacje o jednostce w skróconej formie. Jest to pierwszy ekran widoczny po zalogowaniu.

Funkcje:

- powitanie użytkownika,
- liczba wyjazdów w bieżącym roku,
- liczba strażaków,
- liczba członków MDP,
- liczba zbiórek w bieżącym roku,
- skrót do terminów wymagających uwagi,
- skrót do braków w wyposażeniu pojazdu,
- skrót do ostatnich alarmów,
- karta informacyjna aplikacji,
- karuzela ze statystykami.

Cel modułu:

- szybka ocena stanu jednostki,
- ograniczenie konieczności przechodzenia przez wiele ekranów,
- prezentacja najważniejszych danych w jednym miejscu.

### 6.2. Terminarz badań i szkoleń

Terminarz jest jednym z głównych modułów aplikacji. Pozwala kontrolować aktualność badań, szkoleń, uprawnień i dokumentów członków jednostki.

Funkcje:

- dodanie terminu badania lub szkolenia,
- przypisanie terminu do członka,
- określenie typu terminu,
- zapis daty wykonania,
- zapis daty ważności,
- oznaczenie statusu terminu,
- filtrowanie terminów według typu, członka i statusu,
- wyświetlanie terminów kończących się w najbliższym czasie,
- prezentacja przeterminowanych badań i szkoleń,
- przygotowanie danych do raportu PDF.

Przykładowe typy wpisów:

- badania lekarskie,
- szkolenie podstawowe,
- szkolenie KPP,
- szkolenie kierowcy-konserwatora,
- uprawnienia do kierowania pojazdem,
- inne szkolenia lub dokumenty wymagające odnowienia.

### 6.3. Raporty PDF

Raporty PDF pozwalają zamienić dane z aplikacji w czytelne dokumenty. Funkcja ta wspiera archiwizację, przygotowanie dokumentacji oraz szybkie przekazanie informacji poza aplikację.

Funkcje:

- wybór typu raportu,
- wybór zakresu dat,
- wybór członka, pojazdu lub sprzętu,
- generowanie raportu w formacie PDF,
- zapis raportu,
- udostępnienie raportu,
- oznaczenie daty wygenerowania dokumentu,
- podstawowe podsumowania liczbowe.

Przykładowe raporty:

- raport obecności ze zbiórek,
- raport aktywności członków,
- raport terminów badań i szkoleń,
- raport wyposażenia członka,
- raport inwentaryzacji sprzętu na wozie,
- raport historii użycia sprzętu,
- raport braków w wyposażeniu.

### 6.4. Skanowanie kodów QR i karta sprzętu

Moduł QR umożliwia szybki dostęp do informacji o sprzęcie. Każdy element wyposażenia może posiadać indywidualny kod QR, który po zeskanowaniu otwiera kartę sprzętu.

Funkcje:

- skanowanie kodu QR z poziomu aplikacji,
- powiązanie kodu z elementem wyposażenia,
- otwarcie karty sprzętu po zeskanowaniu,
- podgląd podstawowych danych sprzętu,
- podgląd miejsca przechowywania,
- podgląd przypisania do pojazdu lub szafki,
- podgląd historii serwisowej,
- podgląd historii użycia,
- zapis nowego użycia sprzętu,
- zapis stanu sprzętu po użyciu.

Dane widoczne na karcie sprzętu:

- nazwa sprzętu,
- numer identyfikacyjny lub kod,
- kategoria,
- lokalizacja,
- przypisany pojazd,
- status techniczny,
- data ostatniego użycia,
- data ostatniego serwisu,
- uwagi po użyciu,
- historia zmian stanu.

Statusy sprzętu:

- sprawny,
- wymaga kontroli,
- uszkodzony,
- w serwisie,
- wycofany z użycia.

### 6.5. Historia użycia i historia serwisowa sprzętu

Historia sprzętu pozwala odtworzyć, kiedy dany element był używany, przy jakim zdarzeniu, przez kogo został sprawdzony oraz w jakim stanie pozostał po użyciu.

Funkcje:

- zapis zdarzenia użycia sprzętu,
- powiązanie użycia z wyjazdem, ćwiczeniami lub kontrolą,
- zapis daty użycia,
- zapis osoby odpowiedzialnej,
- opis stanu po użyciu,
- oznaczenie potrzeby serwisu,
- zapis czynności serwisowej,
- historia wykonanych przeglądów,
- historia napraw,
- szybki podgląd ostatnich zdarzeń z poziomu karty sprzętu.

Przykładowe dane wpisu historii:

- data,
- typ wpisu: użycie, kontrola, serwis, naprawa,
- powiązany wyjazd lub ćwiczenie,
- osoba odpowiedzialna,
- stan przed użyciem,
- stan po użyciu,
- notatka.

### 6.6. Inwentaryzacja sprzętu na wozie

Moduł inwentaryzacji pozwala kontrolować wyposażenie znajdujące się na pojeździe. Użytkownik może sprawdzić listę wymaganego sprzętu i oznaczyć, które elementy są obecne, a których brakuje.

Funkcje:

- wybór pojazdu,
- lista sprzętu przypisanego do pojazdu,
- podział sprzętu według skrytek lub kategorii,
- oznaczanie elementu jako obecny,
- oznaczanie elementu jako brakujący,
- oznaczanie stanu sprzętu,
- zapis daty kontroli,
- zapis osoby wykonującej inwentaryzację,
- wykrywanie braków,
- podsumowanie kontroli,
- historia inwentaryzacji,
- wygenerowanie raportu PDF z inwentaryzacji.

Przykładowe statusy podczas inwentaryzacji:

- obecny i sprawny,
- obecny, ale wymaga kontroli,
- brakujący,
- uszkodzony,
- w serwisie.

### 6.7. Moduł alarmów i wyjazdów

Moduł alarmów służy do przeglądania historii zgłoszeń i wyjazdów jednostki.

Funkcje:

- pobieranie listy alarmów z API,
- sortowanie alarmów od najnowszych,
- paginacja danych,
- doładowywanie kolejnych pozycji przy przewijaniu,
- rozróżnienie typu zdarzenia,
- wyświetlanie adresu,
- wyświetlanie daty,
- wyświetlanie autora wpisu,
- rozwijanie szczegółów alarmu,
- prezentacja lokalizacji na mapie,
- powiązanie wyjazdu z użytym sprzętem,
- obsługa sytuacji braku współrzędnych.

Typy zdarzeń:

- `P` — pożar,
- `MZ` — miejscowe zagrożenie,
- inne — tablica gotowości lub wpis informacyjny.

### 6.8. Mapa alarmu

Po rozwinięciu alarmu aplikacja może wyświetlić mapę z lokalizacją zdarzenia.

Funkcje:

- konwersja współrzędnych z formatu DMS do wartości dziesiętnych,
- wyświetlenie mapy,
- ustawienie znacznika miejsca zdarzenia,
- komunikat o braku dokładnego położenia.

### 6.9. Moduł zbiórek i obecności

Moduł zbiórek pozwala dodawać spotkania oraz prowadzić listę obecności.

Funkcje:

- wpisanie tematu zajęć,
- wybór daty z kalendarza,
- zapis spotkania do API,
- wybór spotkania z listy,
- pobieranie listy uczestników,
- sortowanie uczestników według nazwiska,
- zaznaczanie obecnych osób,
- odznaczanie osób,
- licznik obecnych,
- licznik wszystkich uczestników,
- procent frekwencji,
- zapis listy obecności,
- przygotowanie danych do raportu PDF.

### 6.10. Moduł członków

Moduł członków służy do przeglądania listy osób należących do jednostki lub MDP.

Funkcje:

- pobieranie użytkowników z API,
- filtrowanie członków według roli,
- prezentacja członków w kafelkach,
- przejście do szczegółów członka,
- obsługa widoku własnego konta,
- obsługa widoku wyposażenia,
- podgląd terminów członka,
- podgląd obecności i aktywności członka.

### 6.11. Profil członka

Profil członka prezentuje podstawowe informacje o wybranej osobie.

Funkcje:

- imię i nazwisko,
- funkcja,
- sekcja wiekowa,
- liczba obecności na zbiórkach,
- data urodzenia,
- wiek,
- data deklaracji,
- staż,
- podgląd badań i szkoleń,
- przejście do szafki,
- przejście do punktów.

### 6.12. Moduł wyposażenia i szafek

Moduł szafki pozwala kontrolować wyposażenie przypisane do konkretnego członka.

Funkcje:

- pobieranie szafki członka,
- pobieranie listy elementów wyposażenia,
- sortowanie wyposażenia,
- zaznaczanie rzeczy znajdujących się w szafce,
- oznaczanie rzeczy jako wypożyczone,
- rozróżnienie wyposażenia wymaganego i opcjonalnego,
- liczba elementów posiadanych,
- liczba elementów wypożyczonych,
- liczba brakujących elementów wymaganych,
- liczba brakujących elementów opcjonalnych,
- zapis zmian do API,
- obsługa sytuacji, gdy członek nie ma przypisanej szafki.

Statusy elementu wyposażenia:

- `owned` — element znajduje się w szafce,
- `rented` — element jest wypożyczony,
- `optional` — element opcjonalny, którego brakuje,
- `none` — element wymagany, którego brakuje.

### 6.13. Rankingi

Aplikacja posiada ranking obecności oraz ranking aktywności.

Ranking obecności:

- pobieranie członków,
- pobieranie spotkań,
- liczenie udziału członka w spotkaniach,
- sortowanie malejąco według liczby obecności,
- prezentacja miejsc rankingowych,
- wyróżnienie pierwszych trzech miejsc,
- podsumowanie liczby zbiórek, członków i obecności.

Ranking aktywności:

- pobieranie aktywności,
- pobieranie członków,
- obliczanie punktów ważonych,
- sortowanie malejąco według sumy punktów,
- prezentacja rankingu,
- wyróżnienie najlepszych wyników.

Sposób liczenia aktywności:

```text
liczba punktów = punkty * waga
```

### 6.14. Materiały szkoleniowe

Moduł materiałów udostępnia linki do dokumentów szkoleniowych.

Funkcje:

- lista materiałów,
- tytuł materiału,
- krótki opis,
- otwieranie dokumentu w przeglądarce,
- obsługa błędu otwarcia linku.

Przykładowe materiały:

- rozwijanie linii i zajmowanie stanowisk gaśniczych,
- sprzęt ochrony dróg oddechowych,
- ubrania ochronne,
- pierwsza pomoc przedmedyczna.

### 6.15. Logowanie i rejestracja

Moduł autoryzacji odpowiada za dostęp użytkownika do aplikacji.

Funkcje logowania:

- logowanie za pomocą adresu e-mail i hasła,
- walidacja pustych pól,
- obsługa błędów logowania,
- pobieranie danych zalogowanego użytkownika,
- zapis tokenu autoryzacyjnego,
- możliwość pokazania lub ukrycia hasła.

Funkcje rejestracji:

- wpisanie imienia i nazwiska lub nazwy użytkownika,
- wpisanie adresu e-mail,
- wpisanie hasła,
- powtórzenie hasła,
- walidacja zgodności haseł,
- utworzenie konta przez API,
- automatyczne zalogowanie po poprawnej rejestracji.

### 6.16. Dolna nawigacja

Dolna nawigacja pozwala szybko przełączać się między głównymi ekranami aplikacji.

Zakładki:

- Start,
- Wyjazdy,
- Aktywność,
- Nauka,
- Trening.

Funkcje:

- wskazywanie aktywnej zakładki,
- ikony aktywne i nieaktywne,
- ukrywanie nawigacji podczas pisania na klawiaturze,
- obsługa bezpiecznego obszaru ekranu,
- przechodzenie między ekranami bez budowania nadmiernej historii nawigacji.

## 7. Wymagania funkcjonalne

| ID | Wymaganie | Priorytet |
| --- | --- | --- |
| F01 | Administrator może dodać termin badania, szkolenia lub uprawnienia członka. | Wysoki |
| F02 | Aplikacja wyświetla status terminu: aktualny, kończący się lub przeterminowany. | Wysoki |
| F03 | Użytkownik może sprawdzić terminy przypisane do konkretnego członka. | Wysoki |
| F04 | Panel główny prezentuje najważniejsze terminy wymagające uwagi. | Wysoki |
| F05 | Użytkownik może wygenerować raport PDF. | Wysoki |
| F06 | Użytkownik może wybrać typ raportu, np. obecność, aktywność, sprzęt, inwentaryzacja lub terminy. | Wysoki |
| F07 | Raport PDF zawiera podstawowe dane, datę wygenerowania oraz podsumowanie. | Średni |
| F08 | Użytkownik może zeskanować kod QR przypisany do sprzętu. | Wysoki |
| F09 | Po zeskanowaniu kodu QR aplikacja otwiera kartę sprzętu. | Wysoki |
| F10 | Karta sprzętu pokazuje historię serwisową i historię użycia. | Wysoki |
| F11 | Użytkownik może zapisać stan sprzętu po użyciu. | Wysoki |
| F12 | Administrator może przeprowadzić inwentaryzację sprzętu na wozie. | Wysoki |
| F13 | Aplikacja pozwala oznaczać sprzęt jako obecny, brakujący lub wymagający kontroli. | Wysoki |
| F14 | Aplikacja zapisuje historię inwentaryzacji pojazdu. | Wysoki |
| F15 | Użytkownik może wygenerować raport PDF z inwentaryzacji pojazdu. | Średni |
| F16 | Użytkownik może założyć konto. | Wysoki |
| F17 | Użytkownik może zalogować się do aplikacji. | Wysoki |
| F18 | Aplikacja zapisuje token autoryzacyjny. | Wysoki |
| F19 | Aplikacja pobiera dane aktualnego użytkownika. | Wysoki |
| F20 | Użytkownik widzi panel główny ze statystykami jednostki. | Wysoki |
| F21 | Użytkownik może przeglądać historię alarmów. | Wysoki |
| F22 | Użytkownik może rozwinąć alarm i zobaczyć szczegóły. | Wysoki |
| F23 | Aplikacja wyświetla lokalizację alarmu na mapie, jeśli posiada współrzędne. | Średni |
| F24 | Administrator lub opiekun może utworzyć zbiórkę. | Wysoki |
| F25 | Administrator lub opiekun może edytować listę obecności. | Wysoki |
| F26 | Aplikacja wyświetla ranking obecności. | Średni |
| F27 | Aplikacja wyświetla ranking aktywności. | Średni |
| F28 | Użytkownik może przeglądać listę członków. | Wysoki |
| F29 | Użytkownik może otworzyć profil członka. | Wysoki |
| F30 | Użytkownik może przeglądać wyposażenie członka. | Wysoki |
| F31 | Administrator lub opiekun może aktualizować zawartość szafki. | Wysoki |
| F32 | Aplikacja rozróżnia wyposażenie wymagane, opcjonalne i wypożyczone. | Średni |
| F33 | Użytkownik może otwierać materiały szkoleniowe. | Średni |
| F34 | Aplikacja pokazuje komunikaty sukcesu i błędu. | Wysoki |
| F35 | Widoczność funkcji zależy od roli użytkownika. | Wysoki |

## 8. Wymagania niefunkcjonalne

### 8.1. Użyteczność

Aplikacja powinna być prosta w obsłudze i czytelna również dla osób, które nie korzystają na co dzień z rozbudowanych systemów informatycznych. Najczęściej używane funkcje powinny być dostępne z poziomu głównej nawigacji lub modułu aktywności.

### 8.2. Responsywność

Interfejs powinien poprawnie działać na różnych rozmiarach ekranów telefonów. Elementy dotykowe powinny mieć odpowiednią wielkość, a tekst nie powinien wychodzić poza karty i przyciski.

### 8.3. Bezpieczeństwo

Dostęp do API powinien być chroniony tokenem JWT. Aplikacja powinna pobierać i modyfikować dane tylko po poprawnym uwierzytelnieniu użytkownika. Funkcje administracyjne powinny być ograniczone do odpowiednich ról.

### 8.4. Wydajność

Listy danych, takie jak alarmy, członkowie, terminy, wyposażenie czy historia użycia sprzętu, powinny być pobierane w sposób kontrolowany. W przypadku długich list należy stosować paginację, filtrowanie lub ładowanie kolejnych danych podczas przewijania.

### 8.5. Odporność na błędy

Aplikacja powinna obsługiwać sytuacje, w których API nie zwróci danych, użytkownik nie ma szafki, alarm nie posiada współrzędnych, sprzęt nie ma kodu QR, pojazd nie ma przypisanego wyposażenia lub wystąpi błąd połączenia.

### 8.6. Spójność danych

Dane o sprzęcie, pojazdach, użyciu, serwisie i inwentaryzacji powinny być powiązane w taki sposób, aby użytkownik mógł prześledzić historię danego elementu. Zmiana statusu sprzętu powinna być zapisywana w historii.

### 8.7. Czytelność dokumentów

Raporty PDF powinny być generowane w przejrzystej formie. Dokument powinien zawierać tytuł, datę wygenerowania, zakres danych, tabelę wyników i krótkie podsumowanie.

## 9. Technologie

### 9.1. Frontend mobilny

- React Native,
- Expo,
- TypeScript,
- Expo Router,
- React Native Safe Area Context,
- React Native Maps,
- React Native Reanimated Carousel,
- Expo Linear Gradient,
- Expo Notifications,
- React Native UI Datepicker,
- React Native Picker,
- MaterialCommunityIcons.

### 9.2. Backend i API

Aplikacja komunikuje się z backendem za pomocą REST API. Backend odpowiada za uwierzytelnianie, przechowywanie danych użytkowników, alarmów, zbiórek, aktywności, wyposażenia, szafek, terminów, raportów, pojazdów, historii sprzętu i inwentaryzacji.

Przykładowe endpointy:

```text
POST /auth/local
POST /auth/local/register
GET  /users/me?populate=*
GET  /users?populate=*
GET  /alarms
GET  /meets?populate=*
POST /meets
PUT  /meets/:documentId
GET  /activities?populate=*
GET  /items?populate=*
GET  /lockers/:documentId?populate=*
PUT  /lockers/:documentId
GET  /terms?populate=*
POST /terms
PUT  /terms/:documentId
GET  /equipment/:documentId?populate=*
POST /equipment-history
GET  /vehicles?populate=*
POST /vehicle-inventories
GET  /reports
POST /reports/pdf
```

### 9.3. Autoryzacja

System wykorzystuje token JWT. Token jest dołączany do zapytań API w nagłówku:

```text
Authorization: Bearer <token>
```

## 10. Model danych

### 10.1. User

Reprezentuje użytkownika aplikacji.

Przykładowe pola:

- `id`,
- `documentId`,
- `username`,
- `email`,
- `name`,
- `surname`,
- `birthday`,
- `join`,
- `role`,
- `group`,
- `locker`,
- `terms`.

### 10.2. Role

Określa poziom dostępu użytkownika.

Przykładowe role:

- `Admin`,
- `Opiekun`,
- `Członek`.

### 10.3. Term

Reprezentuje termin badania, szkolenia, uprawnienia lub dokumentu.

Przykładowe pola:

- `id`,
- `documentId`,
- `user`,
- `type`,
- `name`,
- `issueDate`,
- `validUntil`,
- `status`,
- `notes`.

### 10.4. Report

Reprezentuje wygenerowany raport PDF.

Przykładowe pola:

- `id`,
- `documentId`,
- `type`,
- `createdAt`,
- `createdBy`,
- `dateFrom`,
- `dateTo`,
- `fileUrl`,
- `summary`.

### 10.5. Equipment

Reprezentuje element wyposażenia jednostki.

Przykładowe pola:

- `id`,
- `documentId`,
- `name`,
- `category`,
- `qrCode`,
- `status`,
- `location`,
- `vehicle`,
- `locker`,
- `lastUsedAt`,
- `lastServiceAt`,
- `history`.

### 10.6. EquipmentHistory

Reprezentuje wpis historii sprzętu.

Przykładowe pola:

- `id`,
- `documentId`,
- `equipment`,
- `type`,
- `date`,
- `relatedAlarm`,
- `responsibleUser`,
- `conditionBefore`,
- `conditionAfter`,
- `description`.

### 10.7. Vehicle

Reprezentuje pojazd jednostki.

Przykładowe pola:

- `id`,
- `documentId`,
- `name`,
- `registrationNumber`,
- `equipment`,
- `compartments`,
- `inventories`.

### 10.8. VehicleInventory

Reprezentuje inwentaryzację sprzętu na wozie.

Przykładowe pola:

- `id`,
- `documentId`,
- `vehicle`,
- `date`,
- `checkedBy`,
- `items`,
- `missingItems`,
- `damagedItems`,
- `notes`,
- `report`.

### 10.9. Alarm

Reprezentuje alarm, wyjazd lub zgłoszenie.

Przykładowe pola:

- `id`,
- `documentId`,
- `date`,
- `type`,
- `address`,
- `description`,
- `author`,
- `coords`,
- `usedEquipment`.

### 10.10. Meet

Reprezentuje zbiórkę lub spotkanie.

Przykładowe pola:

- `id`,
- `documentId`,
- `title`,
- `date`,
- `members`,
- `leadings`.

### 10.11. Item

Reprezentuje element wyposażenia wykorzystywany w szafce członka.

Przykładowe pola:

- `id`,
- `documentId`,
- `name`,
- `required`.

### 10.12. Locker

Reprezentuje szafkę członka.

Przykładowe pola:

- `id`,
- `documentId`,
- `items`,
- `rentals`.

### 10.13. Activity

Reprezentuje aktywność punktową członka.

Przykładowe pola:

- `id`,
- `documentId`,
- `member`,
- `points`,
- `weight`.

## 11. Architektura aplikacji

Aplikacja została podzielona na ekrany, komponenty oraz serwisy.

Przykładowy podział:

```text
src/
├── app/
│   └── screens/
│       ├── DashboardScreen.tsx
│       ├── AlarmsScreen.tsx
│       ├── AttendanceScreen.tsx
│       ├── LearningScreen.tsx
│       ├── ReportsScreen.tsx
│       ├── QrScannerScreen.tsx
│       ├── VehicleInventoryScreen.tsx
│       └── TrainingScreen.tsx
├── components/
│   ├── Alarm.tsx
│   ├── BottomNavigation.tsx
│   ├── CreateMeet.tsx
│   ├── EquipmentCard.tsx
│   ├── EquipmentHistory.tsx
│   ├── Leader.tsx
│   ├── Locker.tsx
│   ├── Member.tsx
│   ├── Members.tsx
│   ├── MeetsHistory.tsx
│   ├── Participant.tsx
│   ├── Points.tsx
│   ├── TermCard.tsx
│   ├── Toast.tsx
│   └── VehicleInventoryItem.tsx
├── contexts/
│   └── AuthContext.tsx
├── services/
│   ├── Auth.ts
│   ├── Reports.ts
│   └── QrScanner.ts
└── assets/
    ├── icons/
    └── logo.png
```

## 12. Nawigacja

Aplikacja wykorzystuje dolną nawigację, która prowadzi do pięciu głównych obszarów:

| Zakładka | Ekran | Opis |
| --- | --- | --- |
| Start | DashboardScreen | Panel główny i statystyki |
| Wyjazdy | AlarmsScreen | Lista alarmów i wyjazdów |
| Aktywność | AttendanceScreen | Zbiórki, członkowie, obecności i wyposażenie |
| Nauka | LearningScreen | Przestrzeń na moduł edukacyjny, terminy i wiedzę |
| Trening | TrainingScreen | Materiały szkoleniowe |

## 13. Interfejs użytkownika

Warstwa wizualna aplikacji została zaprojektowana w minimalistycznym stylu. Główne założenia:

- jasne tło aplikacji,
- białe karty z delikatnymi obramowaniami,
- czerwony kolor jako główny akcent,
- zaokrąglone elementy,
- czytelne ikony,
- ograniczona liczba elementów na ekranie,
- duże obszary dotykowe,
- spójna dolna nawigacja,
- komunikaty typu toast dla akcji zakończonych sukcesem lub błędem.

Podstawowa kolorystyka:

```text
Tło aplikacji:        #EEF0FA
Tekst główny:         #26313D
Tekst pomocniczy:     #7A8491
Kolor główny:         #B8001D
Kolor akcentu:        #D90822
Tło kart:             #FFFFFF
Obramowanie kart:     #E3E7EF
Delikatny czerwony:   #F8DDE1
```

## 14. Obsługa błędów

Aplikacja powinna obsługiwać najczęstsze sytuacje błędne:

- niepoprawne dane logowania,
- brak połączenia z API,
- brak danych w odpowiedzi API,
- brak alarmów,
- brak spotkań,
- brak członków,
- brak szafki użytkownika,
- brak współrzędnych alarmu,
- brak przypisanego kodu QR,
- brak sprzętu przypisanego do pojazdu,
- błąd odczytu kodu QR,
- błąd zapisu inwentaryzacji,
- błąd wygenerowania raportu PDF,
- błąd zapisu obecności,
- błąd aktualizacji wyposażenia.

Komunikaty powinny być krótkie i zrozumiałe, np.:

- `Zapisano listę obecności`,
- `Błąd podczas zapisywania listy obecności`,
- `Zaktualizowano szafkę`,
- `Ten członek nie ma przypisanej szafki`,
- `Nie znaleziono sprzętu dla tego kodu QR`,
- `Zapisano inwentaryzację pojazdu`,
- `Wygenerowano raport PDF`,
- `Nie udało się połączyć z serwerem`.

## 15. Przykładowe scenariusze użycia

### 15.1. Sprawdzenie terminu badania lub szkolenia

1. Administrator otwiera moduł terminarza.
2. Wybiera członka albo filtruje listę według statusu.
3. Aplikacja pokazuje badania, szkolenia i uprawnienia.
4. Użytkownik sprawdza, które terminy są aktualne, kończące się lub przeterminowane.
5. W razie potrzeby aktualizuje datę ważności.

### 15.2. Wygenerowanie raportu PDF

1. Użytkownik przechodzi do modułu raportów.
2. Wybiera typ raportu.
3. Ustawia zakres dat lub wybiera konkretny obiekt, np. członka, pojazd albo sprzęt.
4. Aplikacja pobiera dane z API.
5. System generuje dokument PDF.
6. Użytkownik może pobrać lub udostępnić raport.

### 15.3. Skanowanie kodu QR sprzętu

1. Użytkownik uruchamia skaner QR.
2. Skanuje kod umieszczony na sprzęcie.
3. Aplikacja otwiera kartę sprzętu.
4. Użytkownik sprawdza historię serwisową i historię użycia.
5. Po użyciu sprzętu zapisuje jego aktualny stan.

### 15.4. Inwentaryzacja sprzętu na wozie

1. Administrator wybiera pojazd.
2. Aplikacja wyświetla listę wymaganego wyposażenia.
3. Użytkownik sprawdza sprzęt według listy lub skanuje kody QR.
4. Oznacza elementy jako obecne, brakujące, uszkodzone lub wymagające kontroli.
5. Aplikacja zapisuje wynik inwentaryzacji.
6. Użytkownik może wygenerować raport PDF z kontroli.

### 15.5. Logowanie użytkownika

1. Użytkownik otwiera aplikację.
2. Wybiera opcję logowania.
3. Wpisuje adres e-mail i hasło.
4. Aplikacja wysyła dane do API.
5. Po poprawnym logowaniu zapisuje token i pobiera dane użytkownika.
6. Użytkownik zostaje przeniesiony do panelu głównego.

### 15.6. Utworzenie zbiórki

1. Administrator przechodzi do modułu Aktywność.
2. Wybiera opcję Utwórz spotkanie.
3. Wpisuje temat zbiórki.
4. Wybiera datę.
5. Klika przycisk zapisu.
6. Aplikacja tworzy spotkanie w systemie.
7. Użytkownik otrzymuje komunikat o sukcesie.

### 15.7. Edycja obecności

1. Opiekun otwiera moduł Edycja spotkań.
2. Wybiera spotkanie z listy.
3. Aplikacja pokazuje listę uczestników.
4. Opiekun zaznacza obecne osoby.
5. Aplikacja pokazuje licznik obecności.
6. Opiekun zapisuje zmiany.
7. System aktualizuje listę obecności.

### 15.8. Sprawdzenie alarmu

1. Użytkownik przechodzi do zakładki Wyjazdy.
2. Aplikacja pobiera listę alarmów.
3. Użytkownik wybiera alarm.
4. Aplikacja pokazuje szczegóły zdarzenia.
5. Jeśli dostępne są współrzędne, aplikacja pokazuje mapę.

### 15.9. Aktualizacja szafki

1. Administrator otwiera profil członka.
2. Przechodzi do sekcji Szafka.
3. Zaznacza elementy znajdujące się w szafce.
4. Oznacza elementy wypożyczone.
5. Aplikacja pokazuje liczbę brakujących elementów.
6. Administrator zapisuje zmiany.

## 16. Testowanie

### 16.1. Testy funkcjonalne

Należy sprawdzić:

- logowanie poprawnymi danymi,
- logowanie błędnymi danymi,
- rejestrację nowego użytkownika,
- pobieranie alarmów,
- rozwijanie alarmu,
- wyświetlanie mapy,
- tworzenie zbiórki,
- edycję obecności,
- zapis szafki,
- wyświetlanie rankingów,
- otwieranie materiałów szkoleniowych,
- dodawanie terminu badania lub szkolenia,
- filtrowanie terminów według statusu,
- generowanie raportu PDF,
- skanowanie kodu QR,
- otwieranie karty sprzętu po skanowaniu,
- zapis historii użycia sprzętu,
- przeprowadzenie inwentaryzacji pojazdu.

### 16.2. Testy interfejsu

Należy sprawdzić:

- czy tekst mieści się w kartach i przyciskach,
- czy dolna nawigacja nie zasłania treści,
- czy aplikacja działa na różnych rozdzielczościach,
- czy klawiatura nie zasłania formularzy,
- czy kolory i kontrast są czytelne,
- czy skaner QR i ekrany sprzętu są zrozumiałe dla użytkownika.

### 16.3. Testy błędów

Należy sprawdzić:

- brak internetu,
- brak danych z API,
- brak szafki,
- brak współrzędnych alarmu,
- błąd zapisu danych,
- wygasły token autoryzacyjny,
- niepoprawny kod QR,
- brak sprzętu przypisanego do kodu QR,
- błąd wygenerowania PDF,
- brak wyposażenia przypisanego do pojazdu.

## 17. Uruchomienie projektu

Przykładowa konfiguracja środowiska:

```bash
npm install
npx expo start
```

Wymagana zmienna środowiskowa:

```text
EXPO_PUBLIC_API_URL=<adres_api>
```

Przykład:

```text
EXPO_PUBLIC_API_URL=https://example.com/api
```

## 18. Podsumowanie

Igneris jest aplikacją mobilną zaprojektowaną jako praktyczne wsparcie dla jednostki OSP. Projekt łączy funkcje organizacyjne i operacyjne, ale największy nacisk kładzie na kontrolę terminów badań i szkoleń, generowanie raportów PDF, skanowanie kodów QR sprzętu, historię serwisową i historię użycia wyposażenia oraz inwentaryzację sprzętu znajdującego się na wozie.

Tak zdefiniowany zakres odpowiada na jedne z najważniejszych problemów jednostek OSP: konieczność utrzymania aktualnych danych o ludziach, kontrolę gotowości wyposażenia, dokumentowanie użycia sprzętu oraz przygotowywanie czytelnych zestawień. Aplikacja ma dzięki temu ograniczyć korzystanie z papierowej dokumentacji i arkuszy kalkulacyjnych, a jednocześnie zachować prosty, mobilny i przejrzysty sposób obsługi.
