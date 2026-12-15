# Kreska Ruch 2D

Otwórz index.html w aktualnym Chrome lub Safari. Aplikacja działa lokalnie i nie wysyła zdjęć na serwer.

## Pierwsza animacja

1. Wczytaj zdjęcie. Aplikacja porównuje kolory tła przy krawędziach z wnętrzem kadru. Najlepiej sprawdza się pojedynczy obiekt na kontrastowym tle.
2. Jeśli automat pominął obiekt albo wybrał za dużo, wybierz **Obrysuj część**. Objedź element palcem lub zaznacz punkty konturu, a następnie wybierz **Wytnij**. Pierwszy obrys zastępuje wynik automatu. Następne dodają osobne warstwy, maksymalnie sześć.
3. Wybierz **Ustaw oś** i dotknij miejsca połączenia, np. barku lub nasady skrzydła. Wybierz obrót na zawiasie, podskok, lot po łuku, pełny obrót lub bezruch. Ujemny zakres odwraca kierunek. Dla każdej części możesz wybrać inny ruch.
4. Ustaw długość i rozdzielczość. Wybierz **Eksportuj film**, a następnie **Pobierz**. Przed kolejną zmianą zapisz gotowy film. WebCodecs tworzy MP4 H.264 w 30 kl./s. Awaryjnie MediaRecorder zapisuje MP4 albo WebM w czasie rzeczywistym. Zostaw kartę aktywną.

## Technika

Szkic, tło, wycięte elementy i ziarno papieru są oddzielnymi warstwami. Każda wycinanka zachowuje kształt i porusza się wyłącznie przez obrót oraz przesunięcie. Ubytki tła są wypełniane na podstawie odcieni wokół obrysu. Przy dużych ruchach mogą być widoczne uproszczone miejsca. Unikaj nakładających się obrysów, bo zaznaczone piksele mogą się powtórzyć. Program nie zgaduje anatomii ani zasłoniętych szczegółów.

Opcjonalny motyl to osobny rysunek z pięcioma pozami skrzydeł. W czasie lądowania podąża za pierwszą warstwą. Po wczytaniu własnego zdjęcia ten dodatek jest wyłączony.

## Źródła

Metoda kontrastu grafitu i eksport w movie.js pochodzą z projektu [Kreska](https://github.com/9batalion/Kreska). Wbudowany przykład w base.js i film demonstracyjny wykorzystują [flower.jpg](https://www.flickr.com/photos/vultilion/6056698931/) ze zbioru scikit-learn, autor podany w zbiorze jako danielbuechele, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Zmiany obejmują szkic, wycięcie kwiatu i animację z motylem.

## Animacja stawowa człowieka

Po wczytaniu zdjęcia wybierz **Wykryj stawy**. Na urządzeniach z WebGL 2 aplikacja próbuje uruchomić MediaPipe Tasks Vision 0.10.14 i Pose Landmarker Lite. Gdy brakuje WebGL 2 lub MediaPipe zgłosi błąd, używa TensorFlow.js 4.22.0 i BodyPix 2.2.0 na CPU. Jeśli nie uda się załadować BodyPix, próbuje uruchomić PoseNet 2.2.2 bez maski. Biblioteki pochodzą z jsDelivr, a wagi z Google Storage. Obliczenia odbywają się na urządzeniu. Potrzebny jest dostęp do sieci przy pobieraniu. Pozostałe narzędzia działają lokalnie.

- Analiza oryginału daje do 33 punktów MediaPipe lub 17 punktów BodyPix i PoseNet. Maska jest dostępna w MediaPipe i BodyPix. Program wymaga widoczności wszystkich trzech stawów danej kończyny na poziomie co najmniej 0,60. To próg aplikacji.
- Maska osoby jest dzielona według odległości od odcinków między stawami. Powstają maksymalnie cztery pary wycinanek. Model nie wyznacza precyzyjnego przebiegu rękawów. Skrzyżowane ręce, luźna odzież i zasłonięte nogi mogą powodować błędy.
- Kinematyka prosta przenosi łokieć wraz z ramieniem i kolano wraz z udem. Ruch jest cykliczny, tułów pozostaje nieruchomy. Rozpoznanie pozy nie odtwarza chodu ani intencji osoby.
- **Wskaż 3 punkty** działa bez modelu. Wybierz kończynę, zaznacz bark, łokieć i nadgarstek lub biodro, kolano i kostkę, a następnie wybierz **Połącz**. Bez maski obrys jest przybliżony. Domyślna opcja w trybie ręcznym oznacza prawą rękę. Nowy szkielet zastępuje poprzednie warstwy.

[Dokumentacja MediaPipe](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web)

### Diagnostyka na GitHub Pages

W sekcji **Stawy postaci → Diagnostyka detekcji** wybierz **Test na zdjęciu osoby**. Aplikacja pobiera [fotografię kontrolną MediaPipe](https://storage.googleapis.com/mediapipe-assets/pose.jpg) i pokazuje wynik oraz czas poszczególnych etapów bez zmiany szkicu. Operacja ma limit 45 sekund. Po 90 sekundach bezczynności aplikacja zwalnia wątek z modelem. Po wybraniu innego zdjęcia lub ponowieniu próby warstwy zmienią się dopiero po poprawnym rozpoznaniu i wycięciu kończyny lub po wczytaniu nowego obrazu.

## Wiele obiektów na jednym zdjęciu

Wybierz **Obiekty na zdjęciu → Wykryj obiekty**. Domyślna wersja SSD MobileNet V2 Lite działa na procesorze w osobnym wątku przeglądarki. Panel **Model i próby kontrolne** pozwala przełączyć się na pełną wersję lub eksperymentalny EfficientDet-Lite0 z WebGL 2. Modele są pobierane dopiero na żądanie z jsDelivr i Google Storage. W danej chwili działa jeden detektor. Po 90 sekundach bezczynności wątek jest zwalniany.

1. Wybierz na miniaturze ramkę lub pozycję z listy. Numer rozróżnia obiekty tej samej klasy. Procent to wynik modelu dla klasy, bez oceny dokładności konturu.
2. Jeśli zabrakło obiektu, wybierz **Wskaż obszar** i przeciągnij po miniaturze. **Odrzuć** usuwa propozycję z listy. Gotowe warstwy pozostają w projekcie.
3. Niebieskie pole pokazuje maskę oszacowaną z kolorów na zewnątrz ramki. Pędzel rozszerza maskę, gumka ją zmniejsza. Wybierz **Cofnij**, aby odwrócić ostatni ruch. Dla przedmiotów podobnych do tła może być potrzebny obrys ręczny.
4. **Dodaj warstwę** zatwierdza wycinek. Pierwszy wybór zastąpi domyślne wycięcie. Kolejne obiekty otrzymają oddzielne warstwy, maksymalnie sześć. Ponowne zatwierdzenie tego samego wyboru aktualizuje maskę i zachowuje oś oraz ruch. Obiekty nie łączą się z aktywnym szkieletem postaci.
5. Ustaw oś, zakres i ruch w panelu warstwy. Detektor rozpoznaje cały obiekt. Rozdzielanie na części i dobór gestów pozostają osobnymi zadaniami.

Próby kontrolne wczytują [fotografię Darknet](https://github.com/pjreddie/darknet/blob/master/data/dog.jpg) tylko do podglądu detekcji. Podwójny kadr służy do sprawdzania wyboru dwóch wystąpień tej samej klasy. Miniatura, ramki i etykiety są poza płótnem filmu.

## Animacja po własnej trasie na [GitHub Pages](https://9batalion.github.io/Kreska-Ruch/)

1. Wczytaj scenę. Aby tło było nieruchome, ustaw ruch głównego obiektu na **Bez ruchu**. W przykładzie możesz też wyłączyć motyla.
2. Wybierz **＋ Dodaj ze zdjęcia**. Wskaż element punktem lub obrysuj go i popraw maskę pędzlem albo gumką. Dla gotowego przezroczystego PNG możesz od razu zatwierdzić cały obraz. Do szybkiego testu służy **Samolot z papieru**.
3. Wybierz **Przesuń**, dotknij miejsca startu i zatwierdź. Dostosuj skalę, obrót i oś. Domyślne odniesienie to scena. Po wybraniu innej warstwy jako nadrzędnej jej ruch obejmie też wycinek i jego trasę.
4. Wybierz **Rysuj trasę**. Zacznij od niebieskiego punktu, przeciągnij palec lub stukaj w kolejne miejsca. Przesuwaj punkty, aby poprawić łuk. Wybierz **Gotowe** i ustaw czas oraz zachowanie na końcu. Ruch warstwy dodaje się do ruchu po trasie. Jeśli zależy Ci na dokładnym prowadzeniu osi po linii, pozostaw **Bez ruchu** jako ruch lokalny.
5. Możesz dołożyć do sześciu elementów z innych obrazów. Zmiana kolejności dotyczy ruchomych warstw. Pojedyncze stawy szkieletu nie mają niezależnych tras.

## Oś czasu i klucze postępu

- Do próby wybierz **＋ Lot z klatkami kluczowymi**. Przycisk dodaje osobną warstwę do aktualnej sceny. Przy filmie 6 s romby są w klatkach 0, 60, 90 i 150. Dwa środkowe mają ten sam postęp, więc samolot zatrzymuje się na sekundę. Przeciągnij ostatni romb w prawo, aby opóźnić lądowanie. Dla nieruchomego tła w przykładzie wyłącz motyla i ustaw warstwę „Obiekt” na „Bez ruchu”.
- Dotknij podziałki, aby zatrzymać odtwarzanie. Strzałki obok odtwarzania zmieniają czas o jedną klatkę. Przyciski − i + zmieniają powiększenie, liczba między nimi przywraca pełny widok. **Tory** rozwija warstwy. Wybierz nazwę warstwy, aby ją edytować.
- Dla własnego wycinka najpierw narysuj trasę. W **Ustaw tor** wybierz postęp od 0 do 100% i zapisz romb w bieżącej klatce. Powtórz w innej klatce. Do pierwszego klucza i po ostatnim obowiązuje ich wartość brzegowa. Jeden klucz oznacza stałe położenie na trasie. **Resetuj** usuwa klucze i wraca do automatycznego czasu przejazdu.
- **Od głowicy** i **Do głowicy** przycinają widoczność. **Cały film** przywraca widoczność na całej osi. **Przesuń tu** przenosi początek warstwy wraz z jej ruchem. **Ukryj** i **Solo** wpływają także na film. Przed eksportem sprawdź te opcje.
- **Zakres** pozwala zapętlić fragment podglądu i przejść do nazwanych znaczników. Eksport obejmuje całą długość. Zmiana długości domyślnie zachowuje momenty kluczy. Zaznacz **Rozciągaj ruch** przed zmianą długości, aby przeskalować czasy. Projekt pozostaje w otwartej karcie do czasu jej zamknięcia lub zmiany zdjęcia bazowego.

### Przedłużanie filmu

Pod osią czasu w wierszu **Film** wybierz **+5 s**, **+10 s** lub **+15 s**. Przyciski można naciskać wielokrotnie. Łączny czas jest widoczny obok nich. Wcześniejsze długości można przywrócić z listy **Długość**. Domyślnie klucze zachowują czas, a ostatnia wartość pozostaje na końcu trasy. Aby proporcjonalnie rozłożyć ruch na dłuższy film, zaznacz wcześniej **Rozciągaj ruch przy zmianie długości**.
