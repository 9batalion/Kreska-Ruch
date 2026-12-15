# Kreska Ruch 2D • Plan wykrywania i animacji obiektów

Stan z 15.12.2026 • [Aplikacja](https://9batalion.github.io/Kreska-Ruch/) • [Repozytorium](https://github.com/9batalion/Kreska-Ruch)

## Warunek odbioru wszystkich 24 zadań — GitHub Pages

Użytkownik otwiera [Kreska Ruch](https://9batalion.github.io/Kreska-Ruch/) i wykonuje cały proces w przeglądarce, od wczytania zdjęcia przez rozpoznanie, wycinanie i animację 2D aż do pobrania filmu. Bez instalacji, lokalnego serwera, kluczy API lub osobnej usługi obliczeniowej. Zdjęcia pozostają na urządzeniu.

- Publikujemy statyczne zasoby ze ścieżkami względem katalogu projektu. Wersje skryptów, Workerów, WASM i wag muszą być zgodne po aktualizacji. Preferujemy zasoby z tego samego Pages po sprawdzeniu licencji. Zewnętrzne źródła plików statycznych trzeba przetestować bezpośrednio z domeny aplikacji.
- Modele działają na urządzeniu. Dobieramy wersje z obsługą CPU/WASM, aby sprzętowa akceleracja była opcjonalna. Jeśli model nie działa w tych warunkach, wybieramy lżejszy lub inny algorytm przeglądarkowy.
- Każdy etap sprawdzamy na opublikowanej wersji w Safari na iPhonie i Chrome na komputerze. Zapisujemy commit, urządzenie, wynik i ograniczenia. Test lokalny, symulacja lub działający tryb ręczny nie potwierdzają działania automatyki. Do czasu weryfikacji oznaczamy funkcję jako niepotwierdzoną.

## Jak wznowić

**Następne zadanie to porównanie masek 03A–03B i test importu 03D–03F na Pages. Potem uzupełnianie tła 03C. Jeśli dostępne są Safari na fizycznym iPhonie i WebGL 2, uzupełnij również otwarte próby 01 i 02.** Po przerwie wystarczy polecenie „Otwórz PLAN_KRESKA_2D.md w 9batalion/Kreska-Ruch i wykonaj pierwszy niedokończony etap. Przetestuj go na Pages i uzupełnij dziennik”.

Na początku sprawdź najnowszy main i dziennik. Po etapie zaznacz tylko ukończone pozycje, zapisz wyniki, ograniczenia i następny krok. Nie zmieniaj oryginalnego projektu Kreska. Plik jest publiczny, więc prywatne zdjęcia i dane testowe pozostają poza repozytorium.

## Cel i zakres

Jedno zdjęcie ma dawać krótką animację rysunkową. Analizujemy oryginał, zanim zamienimy go w szkic. Wykrywamy obiekt, wycinamy jego kontur, ustalamy ruchome części i osie, dobieramy gest, a następnie rysujemy klatki na nieruchomym papierze. Bez falowania całego kadru. Gdy brakuje danych, pozostawiamy część w spoczynku i umożliwiamy korektę.

**Ocena zakresu** — 7 etapów, 24 zadań. Mała wersja użytkowa obejmuje etapy 01–03 i jedną animację z 04. Pełny zakres to osobne prace nad mechaniką, roślinami i anatomią. Jeden etap może wymagać kilku sesji. To podział prac, bez gwarancji czasu ani skuteczności modeli.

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
