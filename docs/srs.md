# Specyfikacja wymagań aplikacji Igneris (SRS)

**Temat pracy:** Aplikacja do zarządzania działalnością operacyjną i organizacyjną jednostki Ochotniczej Straży Pożarnej

**Platformy:** Android i iOS

## 1. Wprowadzenie i cel projektu

W ramach pracy inżynierskiej powstaje aplikacja mobilna Igneris, przeznaczona dla jednostek Ochotniczej Straży Pożarnej (OSP). Pomysł na aplikację wynika z potrzeby uporządkowania dokumentacji związanej z codziennym funkcjonowaniem jednostki. Informacje o członkach, terminach badań i wyposażeniu mogą być przechowywane w różnych dokumentach, co utrudnia ich bieżące sprawdzanie.

Celem projektu jest zebranie tych informacji w jednym miejscu i ułatwienie dostępu do nich z poziomu telefonu. Aplikacja ma pomagać między innymi w sprawdzaniu ważności badań i uprawnień, prowadzeniu ewidencji sprzętu oraz kontroli wyposażenia pojazdów. Przewidziano również możliwość przeglądania historii i tworzenia raportów.

## 2. Zakres systemu

Pierwsza wersja aplikacji (MVP) będzie przeznaczona do obsługi jednej jednostki OSP. W jej ramach przewidziano następujące funkcje:

- zarządzanie kontami i dostępem do danych;
- prowadzenie ewidencji członków OSP i MDP oraz kontrolę ważności ich kwalifikacji;
- ewidencjonowanie sprzętu, jego identyfikację kodami QR oraz prowadzenie historii technicznej;
- zarządzanie pojazdami, skrytkami i inwentaryzacją wyposażenia;
- tworzenie raportów PDF, prezentowanie statystyk i rejestrowanie istotnych operacji administracyjnych.

Po ukończeniu wersji podstawowej możliwe będzie rozszerzenie aplikacji o historię wyjazdów i zdarzeń wraz z mapą, ewidencję zbiórek, ćwiczeń i obecności oraz wyposażenie osobiste członków. Funkcje te nie są konieczne do ukończenia MVP.

Aby ograniczyć zakres pracy, nie przewidziano uzyskiwania dostępu bez zgody administratora, obowiązkowego panelu WWW ani obsługi kilku jednostek z jednego konta. Projekt nie obejmuje również rankingów i punktacji, biblioteki materiałów edukacyjnych, osobnego modułu treningowego i osobnego systemu dla MDP, alarmowania, integracji z systemami PSP, powiadomień push, pełnej synchronizacji bez dostępu do internetu ani samodzielnego definiowania ról i uprawnień przez administratora.

## 3. Użytkownicy i zakres dostępu

Z aplikacji będą korzystać członkowie OSP oraz osoby odpowiedzialne za organizację pracy jednostki. Nie każdy członek wpisany do ewidencji musi mieć konto w aplikacji. Z tego powodu konto użytkownika i profil członka są traktowane oddzielnie. Funkcja pełniona w jednostce nie przesądza również o uprawnieniach w systemie.

W aplikacji przewidziano trzy role użytkowników:

| Rola                    | Charakterystyka                                                                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Administrator (`ADMIN`) | Zarządza kontami, członkami, kwalifikacjami, sprzętem, pojazdami, inwentaryzacjami i raportami w obrębie jednostki. Ma dostęp do dziennika audytowego.                                     |
| Opiekun (`SUPERVISOR`)  | Przegląda dane członków powierzonych grup, ich terminy oraz wyposażenie w zakresie uprawnień. W zakresie uzupełniającym prowadzi wybrane czynności organizacyjne, np. zbiórki i obecności. |
| Członek (`MEMBER`)      | Przegląda własny profil, terminy i udostępnione informacje organizacyjne. Może skanować kody QR i odczytywać podstawowe dane sprzętu.                                                      |

### 3.1. Macierz uprawnień

| Operacja                                   | Administrator | Opiekun                      | Członek         |
| ------------------------------------------ | ------------- | ---------------------------- | --------------- |
| Zarządzanie kontami i rolami               | Tak           | Nie                          | Nie             |
| Zarządzanie członkami                      | Tak           | Nie                          | Nie             |
| Odczyt profili członków                    | Tak           | Powierzone grupy             | Własny profil   |
| Dodawanie i edycja terminów                | Tak           | Nie                          | Nie             |
| Odczyt terminów                            | Tak           | Powierzone grupy             | Własne          |
| Odczyt sprzętu i skanowanie QR             | Tak           | Tak                          | Podstawowe dane |
| Zarządzanie sprzętem, historią i pojazdami | Tak           | Nie                          | Nie             |
| Prowadzenie i zatwierdzanie inwentaryzacji | Tak           | Nie                          | Nie             |
| Generowanie raportów                       | Tak           | Podstawowe, w swoim zakresie | Nie             |
| Odczyt dziennika audytowego                | Tak           | Nie                          | Nie             |

Jeśli aplikacja zostanie rozszerzona o dodatkowe funkcje, administrator będzie również zarządzał wyjazdami, spotkaniami, obecnościami i wyposażeniem osobistym. Opiekun będzie mógł prowadzić listy obecności, organizować spotkania i aktualizować wyposażenie osobiste członków powierzonych mu grup. Członek będzie miał dostęp do własnych obecności, przypisanego wyposażenia i udostępnionych informacji o zdarzeniach. Opiekun nie będzie mógł zarządzać kontami ani zmieniać ról użytkowników.

Użytkownik ma dostęp wyłącznie do danych swojej jednostki i tylko w zakresie wynikającym z przypisanych mu uprawnień. Przykładowo opiekun Młodzieżowej Drużyny Pożarniczej (MDP) może przeglądać dane członków powierzonej mu grupy, ale nie wszystkich członków jednostki. W przypadku badań lekarskich aplikacja będzie przechowywać jedynie informacje potrzebne do sprawdzania ich ważności, bez diagnoz i dokumentacji medycznej. Szczegółowy zakres informacji i raportów dostępnych dla poszczególnych ról wymaga jeszcze ustalenia.

## 4. Wymagania funkcjonalne

W tabelach przedstawiono funkcje, które powinna zapewniać aplikacja. Wymagania od F01 do F20 dotyczą wersji podstawowej, a wymagania od F21 do F26 opisują możliwe rozszerzenia. Numeracja ułatwia późniejsze odniesienie się do konkretnych funkcji podczas testowania.

### 4.1. Wymagania podstawowe (MVP)

| ID  | Wymaganie                                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F01 | Użytkownik może założyć konto, potwierdzić adres e-mail, zalogować się po akceptacji przez administratora, korzystać z aktywnej sesji, wylogować się oraz odzyskać dostęp w przypadku utraty hasła. |
| F02 | Administrator może przeglądać potwierdzone zgłoszenia, akceptować lub odrzucać konta, blokować je, aktualizować oraz przypisywać role.                                                              |
| F03 | API ogranicza dostęp do operacji i danych na podstawie roli, jednostki i zakresu użytkownika.                                                                                                       |
| F04 | Administrator może prowadzić ewidencję członków OSP i MDP.                                                                                                                                          |
| F05 | Użytkownik może przeglądać profile członków w zakresie swoich uprawnień.                                                                                                                            |
| F06 | Administrator może dodawać, aktualizować i odnawiać wpisy badań, szkoleń i uprawnień.                                                                                                               |
| F07 | System wylicza status ważności wpisu na podstawie jego daty ważności.                                                                                                                               |
| F08 | Użytkownik może filtrować dostępne terminy według członka, typu i statusu.                                                                                                                          |
| F09 | Administrator może prowadzić ewidencję sprzętu i przypisywać unikalne kody QR.                                                                                                                      |
| F10 | Użytkownik może zeskanować kod QR i otworzyć dostępną kartę sprzętu.                                                                                                                                |
| F11 | Uprawniony użytkownik może przeglądać historię użycia, kontroli, napraw i serwisu sprzętu.                                                                                                          |
| F12 | Administrator może zarejestrować zdarzenie dotyczące sprzętu, a zmiana stanu jest zapisywana razem z historią.                                                                                      |
| F13 | Administrator może prowadzić ewidencję pojazdów i skrytek oraz przypisywać wyposażenie.                                                                                                             |
| F14 | Administrator może rozpocząć inwentaryzację pojazdu i zweryfikować oczekiwane wyposażenie.                                                                                                          |
| F15 | Administrator może zatwierdzić kontrolę po sprawdzeniu wszystkich pozycji.                                                                                                                          |
| F16 | System przechowuje historyczne wyniki inwentaryzacji niezależnie od późniejszych zmian wyposażenia.                                                                                                 |
| F17 | Uprawniony użytkownik może wygenerować i pobrać raport PDF z terminów, historii sprzętu lub inwentaryzacji.                                                                                         |
| F18 | Panel główny prezentuje dostępne statystyki, terminy i braki sprzętowe.                                                                                                                             |
| F19 | System rejestruje istotne operacje administracyjne w dzienniku audytowym.                                                                                                                           |
| F20 | Aplikacja informuje o błędach oraz wynikach operacji zapisu.                                                                                                                                        |

### 4.2. Wymagania uzupełniające

| ID  | Wymaganie                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------- |
| F21 | Administrator może ewidencjonować wyjazdy i powiązany z nimi sprzęt.                                  |
| F22 | Użytkownik może przeglądać dostępne zdarzenia i ich lokalizację na mapie.                             |
| F23 | Administrator lub uprawniony opiekun może tworzyć zbiórki i ćwiczenia oraz prowadzić listy obecności. |
| F24 | Użytkownik może przeglądać dostępne dane o obecnościach.                                              |
| F25 | Uprawniony użytkownik może ewidencjonować wyposażenie osobiste, wypożyczenia i braki członka.         |
| F26 | Uprawniony użytkownik może generować raporty obecności i wyposażenia osobistego.                      |

## 5. Reguły biznesowe

Samo określenie funkcji aplikacji nie wystarcza do opisania jej działania. Istotne są także zasady, według których będą zapisywane, aktualizowane i udostępniane dane. Poniżej opisano najważniejsze z nich.

### 5.1. Konta, jednostka i członkowie

Osoba zainteresowana korzystaniem z aplikacji zakłada konto, podając adres e-mail i hasło. Następnie potwierdza adres za pomocą jednorazowego kodu otrzymanego pocztą elektroniczną. Po potwierdzeniu zgłoszenie pojawia się na liście w ustawieniach administratora. Administrator sprawdza, czy dana osoba powinna mieć dostęp do jednostki, i akceptuje lub odrzuca zgłoszenie. Dopiero zaakceptowane konto umożliwia zalogowanie się. Pierwsze konto administratora jest tworzone podczas inicjalizacji systemu, poza procesem rejestracji.

Ten sam adres e-mail, po ujednoliceniu jego zapisu, nie może należeć do kilku kont. Użytkownik może odzyskać dostęp przez kod przesłany na adres e-mail przypisany do konta. Zmiana lub reset hasła powoduje zakończenie dotychczasowych sesji. Zablokowanie konta uniemożliwia dalsze korzystanie z chronionych funkcji. Reset hasła nie zmienia decyzji administratora o dostępie do jednostki.

Każde konto należy do jednej jednostki i może być powiązane z jednym profilem członka tej jednostki. Jeden profil nie może być przypisany do kilku kont. Ewidencja członków OSP i MDP obejmuje podstawowe dane osobowe, pełnione funkcje i daty przystąpienia. Wiek i staż będą obliczane na podstawie zapisanych dat. Dezaktywacja członka nie powinna powodować automatycznego usunięcia jego historii.

### 5.2. Badania, szkolenia i uprawnienia

Dla każdego badania, szkolenia lub uprawnienia zapisywany będzie jego rodzaj, nazwa, data uzyskania oraz data ważności, jeśli jest wymagana. Data ważności nie może być wcześniejsza od daty uzyskania. Odnowienie kwalifikacji nie powoduje utraty wcześniejszego wpisu. Aplikacja sama określa status ważności na podstawie zapisanych dat.

| Status      | Znaczenie                         |
| ----------- | --------------------------------- |
| `VALID`     | Kwalifikacja aktualna.            |
| `EXPIRING`  | Zbliża się koniec ważności.       |
| `EXPIRED`   | Termin ważności upłynął.          |
| `NO_EXPIRY` | Wpis nie wymaga terminu ważności. |

Kwalifikacja pozostaje ważna do końca wskazanego dnia według czasu obowiązującego w Polsce (Europe/Warsaw). Wstępnie przyjęto, że aplikacja będzie ostrzegać o upływie ważności z 30-dniowym wyprzedzeniem. Szczegóły tej reguły wymagają jeszcze ustalenia. Status widoczny na liście powinien być taki sam jak w raportach i statystykach.

### 5.3. Sprzęt i historia techniczna

Każdy element sprzętu w ewidencji będzie miał unikalny kod QR. Zeskanowanie kodu pozwoli szybko odnaleźć kartę sprzętu, ale nie zastąpi sprawdzenia uprawnień użytkownika.

W aplikacji przewidziano następujące stany techniczne sprzętu:

| Status techniczny     | Znaczenie          |
| --------------------- | ------------------ |
| `OPERATIONAL`         | Sprawny.           |
| `REQUIRES_INSPECTION` | Wymaga kontroli.   |
| `DAMAGED`             | Uszkodzony.        |
| `IN_SERVICE`          | W serwisie.        |
| `RETIRED`             | Wycofany z użycia. |

W historii sprzętu będą zapisywane informacje o jego użyciu, kontrolach, naprawach i przeglądach. Na ich podstawie będzie można ustalić datę zdarzenia, osobę odpowiedzialną oraz stan sprzętu przed i po zmianie. Jeżeli zmienia się stan techniczny sprzętu, odpowiadający mu wpis w historii musi zostać zapisany razem z tą zmianą. Po rozszerzeniu aplikacji możliwe będzie także powiązanie sprzętu z wyjazdem, ćwiczeniem lub członkiem jednostki.

### 5.4. Pojazdy i skrytki

Dany element sprzętu może mieć tylko jedno aktualne przypisanie. Jeśli jest przypisany do skrytki, skrytka ta musi należeć do wskazanego pojazdu. Ten sam element nie może również występować kilka razy na liście wymaganego wyposażenia pojazdu.

Ważne jest rozróżnienie między sprzętem, który powinien znajdować się w pojeździe, a sprzętem, który faktycznie jest w nim umieszczony. Jeśli dany element zostanie przeniesiony, lista wymaganego wyposażenia nie zmieni się automatycznie. Pozwoli to wykryć jego brak podczas kontroli.

### 5.5. Inwentaryzacja

Podczas inwentaryzacji aplikacja wyświetli listę sprzętu, który powinien znajdować się w wybranym pojeździe. Osoba prowadząca kontrolę będzie mogła sprawdzać poszczególne elementy ręcznie lub przez zeskanowanie kodu QR. Obecność i stan techniczny będą zapisywane oddzielnie, ponieważ brak sprzętu nie oznacza, że jest on uszkodzony.

Kontrolę będzie można zakończyć dopiero po sprawdzeniu wszystkich pozycji. Wynik inwentaryzacji oraz wynikające z niej zmiany stanu sprzętu i wpisy w historii muszą zostać zapisane razem. Ponowne zatwierdzenie tej samej kontroli nie może spowodować powstania dodatkowych wpisów. Wyniki zakończonych kontroli powinny pozostać dostępne w pierwotnej postaci, nawet jeśli później zmieni się nazwa lub lokalizacja sprzętu albo lista wymaganego wyposażenia.

### 5.6. Raporty, panel główny i audyt

Użytkownik z odpowiednimi uprawnieniami będzie mógł wygenerować raport PDF. Raport powinien zawierać tytuł, nazwę jednostki, datę utworzenia, zakres danych, tabelę i podsumowanie. W przypadku wcześniejszej inwentaryzacji raport ma przedstawiać zapisany wynik tej kontroli, a nie aktualny stan pojazdu. W pierwszej wersji aplikacji nie przewiduje się konieczności przechowywania osobnego archiwum wygenerowanych plików.

Na ekranie głównym użytkownik zobaczy najważniejsze statystyki oraz informacje o zbliżających się terminach i stanie sprzętu. Zakres widocznych danych będzie zależał od uprawnień. Informacje o brakach z ostatniej zakończonej inwentaryzacji odnoszą się do wyniku tej kontroli i nie potwierdzają aktualnej kompletności wyposażenia.

W aplikacji przewidziano dziennik audytowy, który pozwoli ustalić, kto i kiedy wykonał ważną operację, np. zmienił rolę użytkownika, termin badania, stan sprzętu, zatwierdził kontrolę lub wygenerował raport. Zapis będzie obejmował czas, wykonawcę, jednostkę, rodzaj operacji oraz identyfikator zasobu. Dziennik nie będzie zawierał haseł, tokenów ani pełnych kopii danych wrażliwych. Użytkownicy nie będą mogli zmieniać jego wpisów przez API. W odróżnieniu od historii sprzętu, dziennik audytowy dotyczy przede wszystkim działań użytkowników systemu.

### 5.7. Funkcje uzupełniające

W przypadku rozszerzenia aplikacji informacje o wyjazdach będą wprowadzane ręcznie, bez automatycznego alarmowania. Brak współrzędnych lokalizacji nie będzie uniemożliwiał zapisania zdarzenia. Każdy członek będzie mógł mieć tylko jeden wpis obecności dla danego spotkania, bez naliczania punktów lub tworzenia rankingów. Wyposażenie osobiste będzie częścią ewidencji sprzętu. Informacja o wypożyczeniu elementu lub obowiązku jego posiadania będzie oddzielona od informacji o stanie technicznym.

## 6. Wymagania niefunkcjonalne

Oprócz wymienionych wcześniej funkcji aplikacja powinna być wygodna w obsłudze, bezpieczna i możliwa do dalszego rozwijania. Wymagania dotyczące tych cech przedstawiono w poniższej tabeli.

| ID   | Obszar             | Wymaganie                                                                                                                                                                                                                                                                                                                                         |
| ---- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NF01 | Użyteczność        | Interfejs powinien być prosty, czytelny i dostosowany do użytkowania na telefonie.                                                                                                                                                                                                                                                                |
| NF02 | Responsywność      | Ekrany powinny działać na różnych rozmiarach urządzeń, uwzględniając klawiaturę, obszary bezpieczne oraz czytelne elementy dotykowe.                                                                                                                                                                                                              |
| NF03 | Uwierzytelnianie   | Hasła są przechowywane wyłącznie w postaci bezpiecznych skrótów. API korzysta z serwerowych sesji uwierzytelnianych losowymi tokenami sesyjnymi (opaque bearer tokens) przechowywanymi w bazie w postaci skrótów SHA-256, z serwerowym limitem ważności (30 dni od zalogowania, 7 dni bezczynności) i możliwością natychmiastowego unieważnienia. |
| NF04 | Autoryzacja        | Każdy chroniony endpoint weryfikuje uprawnienia oraz dostęp do konkretnego zasobu. Ukrycie przycisku w aplikacji nie zastępuje kontroli po stronie API.                                                                                                                                                                                           |
| NF05 | Ochrona danych     | Dane członków, w tym osób niepełnoletnich i informacje o ważności badań, są ograniczone do niezbędnego zakresu. Należy ustalić zasady dostępu, retencji, archiwizacji i podstawę przetwarzania przed użyciem rzeczywistych danych.                                                                                                                |
| NF06 | Spójność           | Operacje zmieniające stan sprzętu, jego historię lub wynik inwentaryzacji wykorzystują transakcje oraz ograniczenia integralności bazy.                                                                                                                                                                                                           |
| NF07 | Wydajność          | Listy mogą być filtrowane, sortowane i stronicowane po stronie backendu. Zakres odpowiedzi jest ograniczony do danych potrzebnych danemu ekranowi.                                                                                                                                                                                                |
| NF08 | Odporność na błędy | Aplikacja obsługuje brak połączenia, brak danych, wygasłe sesje i nieudane operacje. Nie potwierdza zapisu, dopóki API go nie zatwierdzi.                                                                                                                                                                                                         |
| NF09 | Raporty            | Dokumenty PDF są czytelne, zawierają zakres danych i datę wygenerowania oraz poprawnie wyświetlają polskie znaki.                                                                                                                                                                                                                                 |
| NF10 | Utrzymanie         | Kod jest podzielony na moduły domenowe; zmiany schematu bazy są realizowane za pomocą migracji.                                                                                                                                                                                                                                                   |
| NF11 | Testowalność       | Reguły biznesowe, uprawnienia i krytyczne procesy zapisu podlegają automatycznym testom.                                                                                                                                                                                                                                                          |
| NF12 | Komunikacja        | Środowisko produkcyjne korzysta z HTTPS; dane uwierzytelniające nie są umieszczane w publicznej konfiguracji aplikacji.                                                                                                                                                                                                                           |
| NF13 | Odtwarzanie danych | Baza danych powinna podlegać regularnym kopiom zapasowym; przed wdrożeniem produkcyjnym należy zweryfikować możliwość ich odtworzenia.                                                                                                                                                                                                            |

## 7. Przykładowe scenariusze korzystania z aplikacji

### 7.1. Kontrola ważności kwalifikacji

1. Administrator otwiera listę badań, szkoleń i uprawnień.
2. Wybiera filtr zbliżających się lub przeterminowanych terminów.
3. System prezentuje wpisy zgodne z filtrem i zakresem dostępu.
4. Administrator otwiera profil członka i rejestruje odnowienie kwalifikacji.
5. System zachowuje poprzedni wpis i przedstawia aktualny status.

### 7.2. Identyfikacja sprzętu

1. Użytkownik uruchamia skaner kodów QR i skanuje oznaczenie sprzętu.
2. System weryfikuje uprawnienia i prezentuje dostępną kartę sprzętu.
3. Administrator może zarejestrować kontrolę lub użycie sprzętu wraz z jego stanem.
4. System zapisuje zdarzenie i aktualny stan, a następnie potwierdza operację.

### 7.3. Inwentaryzacja pojazdu i raport

1. Administrator wybiera pojazd i rozpoczyna kontrolę.
2. System przedstawia listę oczekiwanego wyposażenia.
3. Administrator sprawdza pozycje i odnotowuje obecność oraz stan techniczny.
4. Po sprawdzeniu wszystkich pozycji zatwierdza kontrolę.
5. System zapisuje wynik i przedstawia podsumowanie braków i usterek.
6. Administrator generuje raport PDF z zakończonej kontroli.

### 7.4. Dostęp członka do własnych danych

1. Członek loguje się do aplikacji.
2. Otwiera swój profil oraz listę kwalifikacji.
3. System przedstawia wyłącznie dostępne dla niego dane.
4. Próba odczytu danych innego członka bez uprawnień zostaje odrzucona.
