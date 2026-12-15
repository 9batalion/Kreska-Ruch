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
