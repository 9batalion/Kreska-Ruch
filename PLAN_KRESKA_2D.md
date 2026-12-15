# Kreska Ruch 2D • Studio krótkich filmów 2D na GitHub Pages

Stan z 15.12.2026 • [Aplikacja](https://9batalion.github.io/Kreska-Ruch/) • [Repozytorium](https://github.com/9batalion/Kreska-Ruch)

## Warunek odbioru wszystkich 42 zadań — GitHub Pages

Użytkownik otwiera [Kreska Ruch](https://9batalion.github.io/Kreska-Ruch/) i wykonuje cały proces w przeglądarce, od wczytania zdjęcia przez rozpoznanie, wycinanie i animację 2D aż do pobrania filmu. Bez instalacji, lokalnego serwera, kluczy API lub osobnej usługi obliczeniowej. Zdjęcia pozostają na urządzeniu.

- Publikujemy statyczne zasoby ze ścieżkami względem katalogu projektu. Wersje skryptów, Workerów, WASM i wag muszą być zgodne po aktualizacji. Preferujemy zasoby z tego samego Pages po sprawdzeniu licencji. Zewnętrzne źródła plików statycznych trzeba przetestować bezpośrednio z domeny aplikacji.
- Modele działają na urządzeniu. Dobieramy wersje z obsługą CPU/WASM, aby sprzętowa akceleracja była opcjonalna. Jeśli model nie działa w tych warunkach, wybieramy lżejszy lub inny algorytm przeglądarkowy.
- Każdy etap sprawdzamy na opublikowanej wersji w Safari na iPhonie i Chrome na komputerze. Zapisujemy commit, urządzenie, wynik i ograniczenia. Test lokalny, symulacja lub działający tryb ręczny nie potwierdzają działania automatyki. Do czasu weryfikacji oznaczamy funkcję jako niepotwierdzoną.

## Jak wznowić

**Następne zadanie to 09A.** Rozbudować działające klucze postępu po trasie o osobne tory obrotu, skali, krycia, pozycji i kąta stawu. Następnie 09B i 09C. Odbiór 08 na iPhonie pozostaje otwarty. Wróć do otwartych prób według tabeli poniżej. Polecenie wznowienia — „Otwórz PLAN_KRESKA_2D.md w 9batalion/Kreska-Ruch, sprawdź ostatni wpis i kontynuuj studio od wskazanego zadania. Przetestuj zmiany na Pages i uzupełnij dziennik”.

Na początku sprawdź najnowszy main i dziennik. Po etapie zaznacz tylko ukończone pozycje, zapisz wyniki, ograniczenia i następny krok. Nie zmieniaj oryginalnego projektu Kreska. Plik jest publiczny, więc prywatne zdjęcia i dane testowe pozostają poza repozytorium.

## Studio krótkich filmów 2D • kierunek rozwoju

**Pierwszy cel użytkowy** — na telefonie ustawiam samolot na początku kadru. W 2. sekundzie przeciągam go nad kwiat, w 3. sekundzie nadal ma tam być, a w 5. ląduje. Widzę, gdzie i kiedy zmienia się ruch. Przesuwam moment lądowania bez ponownego rysowania łuku. Zapisuję projekt, wracam do niego i eksportuję film bez oznaczeń edytora.

**Stan studia.** Działają oś czasu, tory warstw i klucze postępu po trasie. Etapy 08 i 09 są częściowo zweryfikowane. Etapy 10–13 są planowane. Numery zachowują ciągłość wcześniejszego planu. O kolejności prac decyduje tabela.

| Kolejność | Zakres | Co będzie można zrobić |
|---|---|---|
| 1. Pierwsze wydanie studia | 08A–08C, 09A–09C | Zobaczyć ścieżki warstw, ustawić klatki kluczowe i poprawić lot palcem |
| 2. Bezpieczna praca | 10A–10C, 03A–03F | Odzyskać projekt, przenieść go między urządzeniami, dopracować maski i tło |
| 3. Animacja | 11A–11C, 04–06 | Połączyć trasę obiektu z ruchem części i rysunkami klatka po klatce |
| 4. Montaż | 12A–12C | Złożyć kilka ujęć, dodać napisy, dźwięk i przejścia |
| 5. Publikacja | 13A–13C, 07 | Przygotować film do wybranego formatu, sprawdzić eksport i uprościć automat |

Otwarte próby 01–02 i 03D–03F wykonać przy najbliższym dostępie do odpowiednich urządzeń. Ręczna animacja ma działać także bez pobrania modeli. Zachować szybki tryb „Ożyw zdjęcie” oraz przejście do studia z tymi samymi warstwami i ruchem.

### Co zaznaczamy na ekranie

| Element | Gdzie go widać | Co zmienia przeciągnięcie |
|---|---|---|
| Głowica odtwarzania | Pionowa kreska przez wszystkie tory | Wyświetlaną klatkę całej sceny |
| Klatka kluczowa | Romb na torze właściwości | Moment osiągnięcia wartości, np. kąta obrotu |
| Punkt trasy i uchwyty | Kółko na łuku i końce stycznych | Przebieg drogi, bez zmiany czasu |
| Oś obrotu lub staw | Krzyżyk na wybranej części | Miejsce obrotu albo połączenia części |
| Znacznik sceny | Chorągiewka nad podziałką | Położenie notatki, np. „start muzyki”, bez zmiany animacji |

Wybór rozpoznawalny po kształcie, obrysie i podpisie. Dotknięcie rombu ustawia czas, zaznacza warstwę i pokazuje odpowiadający jej stan na obrazie. Wybór punktu na łuku pokazuje jego pozycję i opcję „Dodaj klatkę tutaj”. Samo zaznaczenie niczego nie zapisuje. Wszystkie prowadnice, siatki, uchwyty i podglądy są wyłącznie w edytorze.

## 08 • Widoczna oś czasu — najwyższy priorytet

- [ ] **08A** Wspólny zegar podglądu i eksportu. Wydzielić z 04C stałe identyfikatory warstw i relacje rodzic–dziecko. Przeliczać stan dla dowolnej całkowitej klatki bez odtwarzania od początku. Przenieść istniejące czasy względne do przedziałów klatek z końcem wyłącznym. Zmiana długości filmu domyślnie zachowuje momenty akcji. Proporcjonalne rozciąganie wymaga osobnego polecenia. Przed skróceniem wskazać ukryte końcówki.
- [ ] **08B** Pod kadrem stale widoczna podziałka sekund i klatek, głowica, licznik, odtwarzanie, pauza, krok wstecz i w przód, przybliżanie i dopasowanie całego filmu. Osobny tor z nazwą i paskiem widoczności każdej warstwy. Na telefonie stale widoczny aktywny tor i czas, pozostałe tory w wysuwanym panelu. Kadr pozostaje widoczny podczas przewijania. Dotykowe pola trafienia co najmniej 44 × 44 piksele CSS.
- [ ] **08C** Przesuwanie paska razem z kluczami, przycinanie początku i końca bez utraty danych, blokada, ukrywanie, izolowanie i zmiana kolejności. Rozróżnić czas obecności warstwy od czasu jej ruchu. Dodać znaczniki z nazwami, przyciąganie do klatek i znaczników z możliwością wyłączenia oraz odtwarzanie zaznaczonego odcinka.

**Odbiór.** Dla 6 s przy 30 kl./s dostępne są klatki 0–179. W 2 s głowica wskazuje 60. Przewijanie w obie strony i ponowne otwarcie tej samej klatki dają identyczny układ obiektów. Na ekranie o szerokości 390 px widać równocześnie kadr, czas i aktywny tor. Sprawdzić również obrót telefonu.

## 09 • Klatki kluczowe i punkty kontrolne

- [ ] **09A** Rozwijane tory pozycji, postępu po trasie, obrotu, skali, krycia i kąta stawu. Dodawanie rombu przyciskiem, opcjonalne automatyczne kluczowanie z widocznym stanem, przejście do sąsiedniego klucza. Dla tej samej właściwości i klatki aktualizować jedną wartość. Przy wyłączonym zapisie rozróżnić zmianę całej warstwy i edycję wybranego klucza.
- [ ] **09B** Na obrazie zaznaczanie, powiększenie okolicy pod palcem, dodawanie punktu na odcinku, przesuwanie, usuwanie i uchwyty Béziera. Tryby narożny i gładki. Na osi zaznaczanie wielu rombów, przesuwanie grupy, kopiowanie, wklejanie i usuwanie. Obsłużyć kolizje kluczy bez cichego nadpisania. Cofnięcie całego gestu jednym przyciskiem.
- [ ] **09C** Ruch liniowy, zatrzymanie wartości, łagodny start i koniec oraz edytor krzywej prędkości. Oddzielić geometrię trasy od postępu mierzonego długością łuku. Umożliwić pauzę i cofanie po tej samej drodze. Przy aktywnej trasie pozycję wyznacza postęp i jawne przesunięcie lokalne. Zapobiec dwukrotnemu naliczeniu ruchu. Zachować kierunek przy zerowej prędkości.

**Próba montażowa.** Samolot ma cztery klucze postępu. Kwiat i papier są nieruchome.

| Czas | Klatka przy 30 kl./s | Postęp | Oczekiwany obraz |
|---|---|---|---|
| 0 s | 0 | 0% | Start z lewej strony |
| 2 s | 60 | 50% | Samolot nad kwiatem |
| 3 s | 90 | 50% | Koniec sekundowego postoju |
| 5 s | 150 | 100% | Lądowanie i bezruch do końca filmu |

Przesunąć ostatni romb do klatki 165. Lądowanie ma wypaść pół sekundy później. Kształt łuku, czas postoju i pozostałe warstwy mają zostać bez zmian. Następnie zmienić uchwyt łuku i sprawdzić, czy czasy rombów zostały zachowane. Porównać klatki podglądu z filmem.

### Wyniki 08 i pierwszych funkcji 09 • 15.12.2026 • [ad7418f](https://github.com/9batalion/Kreska-Ruch/commit/ad7418f)

- **08A–08B.** Wspólny zegar 30 kl./s dla odtwarzania i eksportu, identyfikatory torów, podziałka, licznik sekund i klatek od zera, skok o klatkę, powiększenie do 16× i dopasowanie. Zmiana długości domyślnie zachowuje momenty akcji. Przed ukryciem końcowych kluczy jest ostrzeżenie. Opcjonalne przeskalowanie czasu sprawdza kolizje kluczy.
- **08C.** Aktywny tor i rozwijana lista warstw, widoczność od i do głowicy, przesunięcie toru z kluczami, blokada, ukrywanie i solo. Kolejność przez „Położenie i trasa”. Nazwane znaczniki i przyciąganie z możliwością wyłączenia. Pętla zakresu dotyczy podglądu. Eksport obejmuje cały film z uwzględnieniem wyciszonych i izolowanych warstw. Stawy zachowują wspólny rytm, a dodatkowy motyl demonstracyjny jest osobną opcją poza torami.
- **09A–09C, część funkcji.** Dla obiektu z trasą dostępny jest tor postępu od 0 do 100%. Przycisk „Ustaw tor” otwiera suwak i edycję rombu. Dostępne są zapis, aktualizacja, przesuwanie pojedynczego klucza, usunięcie, reset i ochrona przed kolizją. Wartości pośrednie mogą być liniowe lub łagodzone. Klucze zastępują automatyczny czas przejazdu. „Lot z klatkami kluczowymi” dodaje do bieżącej sceny samolot z czterema kluczami. Zapis klucza obowiązuje w otwartej karcie, trwały zapis projektu jest w etapie 10.
- **Lokalny Chromium.** Potwierdzono przejście 60 → 61 → 60, przesunięcie ostatniego klucza 150 → 165 przy zachowaniu 0, 60 i 90, zakres 60–90 włącznie, blokadę, solo, znacznik, przesuwanie toru, zmianę długości, zachowanie danych po skróceniu i ponownym wydłużeniu. Sprawdzono szerokości 320, 390 i 844 px w symulacji. W przykładzie z nieruchomym kwiatem klatki podglądu 60, 75 i 90 były identyczne również po przewinięciu. Eksport H.264 1280 × 854 zawiera 180 klatek, 6 s. W próbkach filmu brak linii edytora.
- **Chrome na GitHub Pages.** Pierwsza publikacja zwróciła HTTP 500. Wdrożenie d605850 z tym samym kodem i instrukcją zakończyło się sukcesem. Sprawdzono dodanie przykładowego lotu, wskazanie 50% drogi w klatce 60, kroki 60 → 61 → 60, eksport MP4 10,2 MB i powrót głowicy do klatki 60.
- **Do wykonania.** Sprawdzić na fizycznym iPhonie zmianę orientacji, przesuwanie bliskich rombów, przewijanie powiększonego toru i eksport. Sprawdzić tor z długą nazwą i dużą liczbą warstw. Rozbudować 09A o niezależne właściwości, potem 09B o edycję grupową i styczne oraz 09C o krzywą prędkości. Powtórzyć otwarte testy 01–03.

## 10 • Projekty, materiały i historia

- [ ] **10A** Wersjonowany format projektu z zasobami, scenami, klatkażem, maskami, osiami, trasami, kluczami, stylem i ziarnem papieru. Rozszerzyć cofanie i ponawianie na montaż, maski i usuwanie. Grupować ruch palca w jedną operację.
- [ ] **10B** Lokalny autozapis w IndexedDB, miniatury ostatnich projektów, odzyskanie po zamknięciu karty, komunikat o braku miejsca i trybie bez zapisu. Nie polegać wyłącznie na pamięci przeglądarki.
- [ ] **10C** Przenośne archiwum projektu z oryginałami i opisem JSON, import z walidacją wersji, rozmiaru i zależności. Wspólna biblioteka materiałów, duplikowanie i zastępowanie źródła z zachowaniem ruchu. Pliki użytkownika pozostają lokalne.

**Odbiór.** Zamknąć kartę po autozapisie, odtworzyć projekt i otworzyć archiwum w drugiej przeglądarce. Porównać położenia i maski w pięciu klatkach. Uszkodzone archiwum nie może zastąpić bieżącej pracy.

## 11 • Rysowanie i animacja części

- [ ] **11A** Grupowanie warstw, przypinanie do osi lub stawu, blokady obrotu, korekta długości i podgląd szkieletu. Zmiana rodzica zachowuje położenie w bieżącej klatce. Odrzucać cykle powiązań.
- [ ] **11B** Warstwa rysunkowa z ołówkiem i gumką, pusta klatka, duplikowanie rysunku, określanie czasu ekspozycji i półprzezroczysty podgląd sąsiednich klatek. Pozwolić powtarzać krótki cykl wewnątrz dłuższego ujęcia.
- [ ] **11C** Zapisywane akcje, np. machnięcie skrzydłami lub obrót koła. Regulacja tempa i amplitudy, zamiana wyniku automatu na edytowalne klatki kluczowe. Połączenie lokalnego cyklu z niezależnym ruchem grupy po trasie.

**Odbiór.** Z trzech rysunków skrzydła utworzyć cykl i połączyć go z lotem. Zmiana czasu lądowania nie rozciąga cyklu bez polecenia. Sprawdzić punkt połączenia skrzydła z tułowiem.

## 12 • Montaż ujęć i dźwięk

- [ ] **12A** Widok filmu z miniaturami ujęć. Dodawanie, dzielenie, powielanie, zmiana kolejności, cięcie i przenikanie. Osobny czas filmu i ujęcia. Przy przenikaniu jasno pokazać długość nakładania. Wirtualna kamera 2D z kadrowaniem i zbliżeniem, domyślnie nieruchoma. Faktura papieru pozostaje w przestrzeni ekranu.
- [ ] **12B** Napisy z polskimi znakami, plansze tytułowe i końcowe, bezpieczne marginesy, wybór czasu widoczności i animowane rysowanie liter. Osobna warstwa napisów z możliwością wyłączenia.
- [ ] **12C** Lokalne ścieżki muzyki, efektów i narracji. Podgląd fali audio, cięcie, przesuwanie, wyciszenie, regulacja głośności i zanikanie. Sprawdzić miks oraz połączenie dźwięku z wideo na urządzeniu przed udostępnieniem danego formatu eksportu.

**Odbiór.** Dwa ujęcia po 4 s z przenikaniem 0,5 s dają 7,5 s. Dźwięk kontaktu z podłożem ma pokrywać się z obrazem z tolerancją jednej klatki. Sprawdzić plik poza edytorem.

## 13 • Eksport i wydajność studia

- [ ] **13A** Kadry 16:9, 9:16, 1:1 i proporcje źródła, podgląd przycięcia, wybór 12, 24 lub 30 kl./s. Zmiana klatkażu zachowuje czas w sekundach i sygnalizuje zbieżne klucze. Najpierw testy 3–12 s, następnie 30 i 60 s w HD oraz Full HD zależnie od pamięci.
- [ ] **13B** Eksport filmu lub zakresu, pojedynczej klatki PNG i sekwencji klatek. Przed eksportem sprawdzić dostępne kodeki i obsługę dźwięku. Podać format, szacowaną wielkość, postęp i możliwość anulowania. Nie pomijać dźwięku bez ostrzeżenia.
- [ ] **13C** Lżejszy podgląd podczas przeciągania, pełna jakość po zatrzymaniu, pamięć podręczna masek i nieruchomego tła. Przetwarzanie w Workerze tam, gdzie dostępne. Mierzyć opóźnienie przewijania, szczyt pamięci i czas eksportu. Przy braku zasobów zaproponować niższą rozdzielczość, zachowując projekt.

**Odbiór.** Na Pages sprawdzić Chrome i Safari na iPhonie. Dla każdej próby zapisać urządzenie, wersję przeglądarki, długość, rozdzielczość, liczbę warstw, kodek, wynik i ograniczenia. Porównać pierwszą, środkową i ostatnią klatkę. Potwierdzić brak prowadnic w pliku, zgodność dźwięku i możliwość powrotu do edycji po anulowaniu.

## Analiza zdjęcia i automatyczna animacja

Jedno zdjęcie ma dawać krótką animację rysunkową. Analizujemy oryginał, zanim zamienimy go w szkic. Wykrywamy obiekt, wycinamy jego kontur, ustalamy ruchome części i osie, dobieramy gest, a następnie rysujemy klatki na nieruchomym papierze. Bez falowania całego kadru. Gdy brakuje danych, pozostawiamy część w spoczynku i umożliwiamy korektę.

**Zakres** — 13 etapów i 42 zadania. Etapy 01–07 obejmują 24 zadania związane z analizą zdjęcia i automatyczną animacją. Etapy 08–13 dodają 18 zadań edycyjnych i montażowych. Zakres obejmuje kilka wydań.

| Poziom | Co da się uzyskać | Trudność |
|---|---|---|
| Rozpoznanie | Detektor COCO ma 80 kategorii, np. rower, samochód, ptak, kot, pies, zegar. Wynik to ramka i klasa. | Średnia |
| Wycinanie | Maska konkretnego egzemplarza, również po dotknięciu obiektu spoza listy klas. | Średnia |
| Mechanika | Obrót koła, wskazówki lub sztywnej części wokół znanej osi. | Średnia |
| Natura | Podział na płatki, liście, skrzydła, ogon i łapy. Każda rodzina wymaga osobnych reguł. | Duża |
| Pełna akcja | Chód z kontaktem łap z podłożem, lot ptaka i zmiana widoku zasłoniętych części. | Badawcza |

80 kategorii wykrywania nie oznacza 80 gotowych animacji. Pierwszy cel to sześć klas testowych — zegar, rower, samochód, pies, kot i ptak. Kwiaty i drzewa testujemy osobno, bez założenia, że detektor COCO je nazwie.

## Punkt wyjścia przed poprawkami 01A–01C

Wersja kodu 5fc6e67. Pages działa z main. studio.js zawiera szkic, wycinanie na podstawie kolorów brzegów, obrysy ręczne, wypełnianie tła i ruchy warstw. pose.js zawiera detekcję człowieka i pary połączonych segmentów. movie.js odpowiada za film. Ręczne stawy, syntetyczny szkielet i MP4 przeszły próby. Automatyczna detekcja na Pages zatrzymała się na ładowaniu. Próba anulowania lokalnie używała symulowanego modelu. **Rzeczywista detekcja na urządzeniu pozostaje niepotwierdzona.** Rysowany motyl w przykładzie jest dodatkiem, a nie wynikiem rozpoznania owada.

## 01 • Najpierw niezawodne ładowanie modeli — priorytet krytyczny

- [ ] **01A** Odtworzyć problem na publicznej stronie. Osobno zmierzyć start Workera, import JS, ładowanie WASM, pobranie wag i pierwszą analizę. Sprawdzić wersje skryptów w pamięci podręcznej, CORS i obsługę importów. Pokazać etap błędu bez ujawniania zdjęcia.
- [ ] **01B** Zapewnić możliwość przerwania i ponowienia, zwalnianie zasobów, odrzucanie spóźnionych wyników i działanie ręcznej edycji bez sieci. Wersjonować adresy zmienianych skryptów. Przetestować przypięte wersje zależności oraz możliwość hostowania modeli po weryfikacji licencji.
- [ ] **01C** Sprawdzić prawdziwe zdjęcie osoby z widocznymi stawami, zdjęcie bez osoby oraz celowo niedostępny model. Osobno sprawdzić Chrome i Safari na iPhonie. Brak sprzętu odnotować jako brak testu.

Odbiór — model zwraca sensowne stawy na zdjęciu człowieka, kwiat nie dostaje szkieletu, a błąd lub anulowanie przywraca edytor. Sam sukces GitHub Actions nie potwierdza działania modelu.

### Wyniki etapu 01 z 15.12.2026

Wdrożenie 218888d, publiczne GitHub Pages w Chrome bez WebGL 2. Poniższe wyniki obejmują test detekcji. Pola odbioru pozostają otwarte do sprawdzenia na obu platformach.

- **01A, odtworzono w Chrome.** W wersji e2174c5 biblioteka, WASM i wagi MediaPipe załadowały się. Analiza zdjęcia osoby i kwiatu kończyła się błędem activeTexture. W tej przeglądarce brak kontekstu WebGL 2. Sam wybór CPU w MediaPipe nie wystarczył. Zmierzono osobno start wątku 13 ms, bibliotekę JS 10 ms, WASM 52 ms, wagi 18 ms, inicjalizację 406 ms oraz błąd analizy po 2 ms na zdjęciu kontrolnym.
- **01B, wdrożono.** Osobny skrypt Worker, wersjonowane adresy, pomiar etapów, limit 45 s, przerwanie i zwalnianie bezczynnego wątku. Na Pages po anulowaniu następny test zadziałał. Lokalnie sprawdzono symulowaną awarię biblioteki i zachowanie warstw. Wagi nadal pobierane z zewnętrznych źródeł. Pozostaje ocena licencji dla samodzielnego hostowania.
- **01C, częściowo.** BodyPix na CPU zwrócił dla osoby 17 punktów, maskę i 3 kończyny spełniające próg. Pierwsza analiza trwała 4957 ms, po anulowaniu i ponowieniu 5477 ms. Kwiat dał 0 punktów, warstwy pozostały bez zmian. Nie potwierdzono poprawności każdej współrzędnej ani pełnego eksportu z rozpoznanej osoby na Pages.
- **Do sprawdzenia** — Safari na fizycznym iPhonie, ścieżka MediaPipe z działającym WebGL 2, alternatywna ścieżka PoseNet, niedostępne wagi na Pages i eksport z pełnej sylwetki. Bez ponownego publikowania prywatnych zdjęć. W sekcji Stawy postaci rozwiń Diagnostykę detekcji, naciśnij Test na zdjęciu osoby i zapisz wynik. Wczytaj własne zdjęcie do testu edytora, wybierz Wykryj stawy, sprawdź osie i pobierz film. Powtórz próbę po przerwaniu.

## 02 • Wiele obiektów na zdjęciu — wysoki priorytet

- [ ] **02A** Utworzyć moduł detektora. Porównać MediaPipe EfficientDet-Lite0 i SSD MobileNetV2 na tych samych obrazach. Zmierzyć rozmiar pobrania, czas pierwszej i kolejnej analizy oraz błędy dla każdej klasy. Ładować tylko potrzebny model.
- [ ] **02B** Dodać listę wykryć z nazwą, pewnością i podświetleniem ramki. Przeliczać pozycje względem oryginalnego kadru. Tłumić powtórne ramki tej samej klasy tylko wtedy, gdy model sam ich nie usuwa.
- [ ] **02C** Zachować osobne identyfikatory obiektów tej samej klasy. Użytkownik może zmienić wybór, odrzucić błędne wykrycie albo wskazać inny element. Nie kasować istniejących warstw po błędzie.

Odbiór — na zdjęciu z dwoma rowerami można wybrać każdy niezależnie. Dla każdej klasy zapisać trafienia, pominięcia i fałszywe alarmy.

### Wyniki 02A–02C i początek 03B • 15.12.2026

Wdrożenia 8db4d51 i b5dad43 na Pages, Chrome bez WebGL 2. Pola odbioru są otwarte do testów Safari i dalszych pomiarów. Detektor startuje na żądanie. Domyślna wersja Lite przetworzyła pojedyncze zdjęcie szybciej i pobrała mniejszy model.

| Model CPU | Rozmiar plików modelu | Uruchomienie | Analiza | Pies | Rower | Samochód |
|---|---:|---:|---:|---:|---:|---:|
| SSD MobileNet V2 Lite | 18,6 MB | 3810 ms | 3082 ms | 89% | 97% | 84% |
| SSD MobileNet V2 | 67,8 MB | 7330 ms | 5390 ms | 89% | 98% | 72% |

Wyniki klas to wskazania modeli dla jednej [fotografii kontrolnej Darknet](https://github.com/pjreddie/darknet/blob/master/data/dog.jpg). Rozmiar obejmuje pliki modelu z Google Storage, również te dostępne w pamięci podręcznej. Nie oznacza całkowitego transferu strony.

- W podwójnym kadrze z dwiema kopiami zdjęcia model Lite wykrył oba rowery (92% i 96%) oraz jednego psa. Pominął drugiego psa i oba samochody. Pełny model wykrył oba rowery (95% i 90%), jednego psa i jeden samochód. Powtórne analizy tego zmienionego kadru zajęły 2912 i 5672 ms. Dla kwiatu model Lite nie zwrócił żadnej klasy.
- Sprawdzono na Pages wybór obu rowerów, odrzucenie jednego z nich, zachowanie listy przy braku WebGL 2, ręczną ramkę na kwiecie, pędzel, cofanie i dodanie warstwy. Lokalnie na symulowanych wykryciach sprawdzono łączenie dwóch masek z obrysem, aktualizowanie bez duplikatów, błędy pobierania, anulowanie i eksport MP4.
- **Otwarte** — właściwe porównanie EfficientDet-Lite0 na WebGL 2, urządzenie mobilne Safari, zdjęcie dwóch różnych rowerów oraz więcej klas na niezależnych scenach. Podwójny kadr testuje identyfikatory, bez oceny ogólnej skuteczności detektora.
- **03A i 03B** — objects.js ma wstępną maskę opartą na histogramie otoczenia ramki, pędzel, gumkę i cofanie. Złożone tło może dawać dziury. Zachować ręczną korektę przy wdrażaniu segmentacji i filtracji spójnych obszarów. Dla obiektów o podobnych barwach zasadne jest porównanie z maską uzyskaną po wskazaniu punktu.

## 03 • Kontur i nieruchome tło — wysoki priorytet

- [ ] **03A** Wypróbować MediaPipe Interactive Image Segmenter z punktem wewnątrz obiektu. Dla automatu porównać środek ramki z kilkoma punktami na pierwszym planie. Środek roweru może wypaść w pustym miejscu.
- [ ] **03B** Oczyścić maskę przez analizę spójnych obszarów i delikatną morfologię. Zachować otwory, cienkie gałęzie i szprychy. Dodać pędzel dodawania i odejmowania, cofanie oraz podgląd na kontrastowym tle.
- [ ] **03C** Oddzielić tło raz przed animacją. Porównać obecną dyfuzję z wypełnianiem fragmentami sąsiedniej tekstury. Ustalić kolejność przesłaniania warstw.

Odbiór — animuje się wybrany obiekt. W klatkach źródłowych poza sumą obszarów ruchu różnica pikseli wynosi zero. Sprawdzić obwódki i ślady po poprzednim położeniu przy maksymalnym wychyleniu.

### 03D–03F • Elementy z kolejnych zdjęć i rysowanie trasy ruchu

Przykład — na pierwszym zdjęciu jest gałąź. Z drugiego zdjęcia wycinamy ptaka, ustawiamy go na gałęzi i rysujemy palcem łuk prowadzący na drugą gałąź. W podglądzie ptak leci po wyznaczonej trasie, zwalnia i siada. Ruch skrzydeł można później dodać niezależnie w 06C.

- [ ] **03D** Dodać przycisk „Dodaj element ze zdjęcia”. Zachować pierwszą scenę i wszystkie ustawienia. W osobnym podglądzie kolejnego obrazu umożliwić wybór wykrytego obiektu, ręczny obrys i poprawki maski. Przyjąć również PNG z przezroczystością. Zatwierdzony wycinek ma własne źródło i maskę. Przekształcić go w szkic z tym samym ołówkiem i jedną nieruchomą fakturą papieru dla całej sceny. Nie wycinać dziury w obrazie bazowym. Anulowanie importu pozostawia projekt bez zmian.
- [ ] **03E** Umożliwić przesunięcie, skalowanie, obrót i zmianę kolejności nakładania. Wskazać punkt zaczepienia, np. łapy ptaka. Pozwolić przypiąć element do wybranej warstwy, aby poruszał się razem z nią, albo pozostawić go niezależnie. Dla każdej warstwy zachować osobne ustawienia. Współrzędne sceny i warstwy nadrzędnej rozróżnić w opisie z 04C.
- [ ] **03F** Dodać „Narysuj trasę” dla wycinków z dowolnego zdjęcia. Palcem lub myszą wyznaczyć linię prostą, krzywą albo zamkniętą pętlę od punktu zaczepienia. Wygładzić drżenie dłoni krzywymi Béziera i umożliwić poprawianie punktów, cofanie oraz usunięcie trasy. Prędkość wyliczać z długości drogi, niezależnie od tempa rysowania. Ustawić czas startu, czas przejazdu, łagodne ruszanie i hamowanie, stały kąt albo obrót zgodny z kierunkiem ruchu. Po zakończeniu pozwolić na zatrzymanie, powrót lub powtarzanie zamkniętej trasy. Ruch po trasie łączyć z ruchem lokalnym części. Linie pomocnicze pokazywać tylko podczas edycji.

Odbiór — na GitHub Pages wczytać dwie fotografie, ustawić ptaka na gałęzi i wyeksportować przelot po łuku. Sprawdzić początek i koniec trasy, brak śladów i linii pomocniczych, nieruchomość papieru oraz tę samą trasę po zmianie rozdzielczości. Dodać trzeci obraz i niezależną trasę. Sprawdzić przesłanianie, przypięcie elementu do ruchomej warstwy oraz zachowanie sceny po anulowaniu importu. Powtórzyć w Chrome i Safari na iPhonie.

### Wyniki 03A–03F • 15.12.2026 • [97ad8f2](https://github.com/9batalion/Kreska-Ruch/commit/97ad8f23c8df95ea05daf7a113658314a40d202d)

- **03A–03B w toku.** Narzędzie „Punkt” porównuje koszt przejścia przez krawędzie od wskazanego miejsca i od tła. Filtruje spójne obszary na CPU. Dla zbliżonych kolorów może być potrzebna korekta obrysem, pędzlem i gumką. Pozostaje porównanie z MediaPipe Interactive Image Segmenter oraz test cienkich detali.
- **03D–03F wdrożone, odbiór częściowy.** Do sześciu dodatkowych wycinków. Każdy ma własną maskę, punkt zaczepienia, skalę, obrót, kolejność i opcjonalne powiązanie z inną warstwą. Trasa jest zapisana względem kadru. Przy przypięciu ruch rodzica obejmuje również trasę. Punkty wyznaczają krzywe Béziera. Przebytą odległość wyznacza tabela długości łuku. Dostępne są czas startu, czas ruchu, łagodzenie, obrót wzdłuż drogi, zatrzymanie, powrót i pętla. Stawy szkieletu pozostają połączone, bez osobnych tras.
- **Chrome na GitHub Pages.** Do przykładowego zdjęcia dodano samolot, wyznaczono trasę czterema kliknięciami, włączono obrót w kierunku lotu. Eksport 1280 × 854 zakończył się linkiem do MP4 o wielkości 9,5 MB.
- **Lokalny Chromium.** Przesunięcie, trasa z 25 punktami, anulowanie zmiany, eksport 960 px, anulowanie importu, dwie warstwy z pliku JPEG wybrane punktem i obrysem, zmiana kolejności, przypięcie i ustawienie osi. Przy szerokości 390 px nie było poziomego przewijania. Osobny film kontrolny ma 180 klatek H.264, 1280 × 854 i 6 s. Na próbkach klatek tło pozostało nieruchome, bez linii pomocniczych.
- **Do sprawdzenia na Pages.** Import różnych zdjęć i PNG z przezroczystością, dwie niezależne trasy, porównanie po zmianie rozdzielczości i pełna próba na fizycznym iPhonie. W 03C pozostaje porównanie metod naprawy tła pod elementami wyciętymi ze sceny bazowej.

## 04 • Mechanika — pierwsza pełna animacja

- [ ] **04A** Zegar analogowy. W ramce zegara szukać tarczy przez transformatę Hougha i dopasowanie elipsy. Wykryć odcinki wskazówek, ich wspólną oś i wyciąć je. Pominąć zegary cyfrowe. Przy braku pewności umożliwić dotknięcie osi.
- [ ] **04B** Rower i samochód z boku. Szukać pary kół o zgodnej perspektywie. Oddzielić koła od ramy i nadwozia. Przy jeździe dobierać kąt obrotu z zależności droga / promień. Nie obracać błotników.
- [ ] **04C** Wspólny opis części — identyfikator, maska, rodzic, oś, zakres, kolejność i klatki kluczowe. Dodać wybór akcji po klasie i geometrii. Gdy brak części, nie uruchamiać przypadkowego ruchu.

Odbiór — wskazówka obraca się wokół nieruchomego środka, a tarcza pozostaje stała. Koła obracają się bez zmiany rozmiaru. Wyeksportować przykład MP4.

## 05 • Rośliny i przedmioty spoza listy klas

- [ ] **05A** Kwiat z przodu. Sprawdzić segmentację wododziałową z markerami i analizę promieniową konturu. Obracać pojedyncze płatki od nasady w kolejnych fazach otwierania.
- [ ] **05B** Gałąź i liście. Na masce odseparowanej gałęzi zastosować szkieletyzację i graf rozgałęzień. Odrzucić krótkie odnogi wynikające z szumu. Liście osadzić na końcach gałązek.
- [ ] **05C** Dla obiektu bez etykiety dodać tryb wskazania punktu, osi i jednego ruchu. Przy zbyt skomplikowanym tle użyć ręcznego obrysu.

Odbiór — na próbkach kwiatu i gałęzi poruszają się wyłącznie rozdzielone elementy. Przy błędnym podziale dostępna jest korekta.

### Korekta 05A • 15.12.2026 • [aabb8da](https://github.com/9batalion/Kreska-Ruch/commit/aabb8da)

Drugi kwiat na brzegu przykładu zaburzał histogram tła i wycięcie obejmowało tylko fragment korony. Nowa metoda szuka granicy barw w 720 kierunkach, koryguje środek i ogranicza odstające promienie. Obejmuje całą zwartą koronę w ciepłych kolorach na chłodniejszym tle. Delikatny obrót wokół nasady łączy się z ugięciem przy kontakcie z motylem. Dla małych lub rozproszonych masek ogólnych automat wstrzymuje ruch do ręcznego wyboru. Dla pozostałych ogólnych masek zmniejszono domyślne wychylenie.

W lokalnym Chromium wykryto koronę przy 960, 1280 i 1920 px. W klatkach 47 i 128 podglądu oraz lokalnego MP4 1280 × 854 środek i boczne płatki przesunęły się w poziomie o −9 px, próbka tła o 0 px. Na Pages w Chrome potwierdzono wybór „Kwiat”, „Delikatne ugięcie”, przejście do obu klatek i eksport MP4. Zrzut z Pages przekroczył limit czasu. Pozostaje test wizualny na iPhonie. W 05A pozostają osobne płatki, inne kolory, perspektywy i próby negatywne.

## 06 • Zwierzęta i anatomia — etap badawczy

- [ ] **06A** Pies i kot. Ocenić model punktów anatomicznych trenowany na AP-10K. Sprawdzić licencję wag, konwersję do ONNX, zgodność z ONNX Runtime Web i wydajność telefonu. Osobno zaplanować segmentację uszu i ogona.
- [ ] **06B** Zacząć od prostego gestu, np. uniesienia przedniej łapy. Kinematyka prosta dla połączonych części, odwrotna dwusegmentowa lub FABRIK dla zadanej pozycji końcówki. Ograniczyć kąty i blokować łapę podczas kontaktu z podłożem. Pełny chód dopiero po tych próbach.
- [ ] **06C** Ptak. Osobno wykrywać tułów, głowę i widoczne skrzydło. Najpierw skłon głowy. Dla lotu przygotować oddzielne rysowane fazy skrzydeł. Nie zakładać, że z jednego ujęcia da się odzyskać niewidoczne pióra.

Odbiór — długości połączonych części pozostają stałe, kończyny się nie odrywają. Dla zasłoniętych stawów aplikacja prosi o korektę albo pozostawia część nieruchomą.

## 07 • Automatyczny wybór akcji i testy końcowe

- [ ] **07A** Zbudować tryb „Ożyw zdjęcie”. Kolejność decyzji — rozpoznanie, maska, ocena części, wybór akcji, podgląd. Przy braku pewności podświetlić fragment wymagający wskazania. Nie uruchamiać wszystkich modeli naraz.
- [ ] **07B** Przygotować zestaw kontrolny co najmniej 36 zdjęć z prawem do użycia — po pięć dla sześciu klas i sześć trudnych scen. Dodatkowo osobne ilustracje i próby negatywne. Mierzyć trafność klas, IoU masek względem obrysów, błąd położenia osi i liczbę ręcznych korekt. Nie wyciągać z małej próby wniosków o wszystkich zdjęciach.
- [ ] **07C** Przetestować 3, 6 i 12 sekund, pion i poziom, urządzenie mobilne, eksport, zmianę zdjęcia i anulowanie. Dla pętli porównać położenie przy t=0 i t=T oraz ciągłość ostatniego kroku. Sprawdzić działanie aktualnej wersji na Pages.

Odbiór — raport osobno dla każdej klasy z przykładem udanym i błędnym, czasem pracy i informacją o urządzeniu. Rozróżnić funkcje gotowe, eksperymentalne i nieprzetestowane.

## Dokumentacja do kolejnych etapów

- [MediaPipe Object Detector](https://developers.google.com/edge/mediapipe/solutions/vision/object_detector)
- [MediaPipe Interactive Image Segmenter](https://ai.google.dev/edge/mediapipe/solutions/vision/interactive_segmenter)
- [MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web)
- [MMPose — zbiory punktów anatomicznych zwierząt](https://mmpose.readthedocs.io/en/latest/dataset_zoo/2d_animal_keypoint.html)
- [FABRIK — Aristidou i Lasenby](https://www.andreasaristidou.com/publications/papers/FABRIK.pdf)

## Dziennik wznowienia

| Data | Kod | Wynik | Następne zadanie |
|---|---|---|---|
| 15.12.2026 | 5fc6e67 | Pages opublikowane. Potwierdzono ręczne połączenia i testy syntetyczne. Ładowanie realnego modelu na Pages nierozstrzygnięte. | 01A |
| 15.12.2026 | 218888d | Chrome na Pages, wykrywanie CPU potwierdzone na zdjęciu kontrolnym. Przerwanie i ponowienie działa. | Odbiór 01 na iPhonie oraz 02A |
| 15.12.2026 | b5dad43 | Wykrywanie obiektów, wybór i edycja maski na Pages. Dwie wersje SSD sprawdzone w Chrome. | 03A oraz otwarte próby Safari i WebGL 2 |
| 15.12.2026 | 97ad8f2 | Warstwy z kolejnych zdjęć i trasy 2D. Chrome na Pages potwierdził edycję trasy i eksport MP4. | Porównanie masek 03A–03B, odbiór importu 03D–03F, potem 03C |
| 15.12.2026 | Plan studia | Dodano 08–13. Wersja aplikacji 97ad8f2 bez zmian. | 08A wspólny zegar, 08B widoczna oś czasu, 08C tory, następnie 09 |
| 15.12.2026 | ad7418f / d605850 | 08 i część 09 na Pages. Potwierdzono wybór klatki, klucz postępu i eksport w Chrome. | 09A pozostałe właściwości, test 08 na iPhonie |
| 15.12.2026 | aabb8da | Poprawiono maskę i ruch całej korony w przykładzie. | 09A oraz dalsze testy 05A |
