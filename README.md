# Kreska Ruch

Otwórz index.html w aktualnym Chrome lub Safari albo udostępnij katalog główny gałęzi main w GitHub Pages. Bez instalacji i bez serwera obliczeniowego. Zdjęcie pozostaje w przeglądarce.

1. Wczytaj zdjęcie. Auto szuka twarzy en face, w pozostałych przypadkach symuluje głębię wokół środka kadru.
2. Możesz wybrać Portret i dotknąć środka twarzy, Wiatr i dotknąć np. kwiatu lub Wodę i wskazać brzeg. Wyśrodkuj ruch usuwa własny punkt.
3. Dostosuj siłę, ołówek i fakturę. Wybierz 3, 6, 9 lub 12 sekund i rozdzielczość. Kadr zachowuje proporcje z zaokrągleniem do parzystych wymiarów.
4. Eksportuj film i pobierz go przed kolejną zmianą. WebCodecs tworzy MP4 H.264 30 kl./s. Awaryjnie MediaRecorder nagrywa w czasie rzeczywistym do MP4 albo WebM. Pozostaw kartę na pierwszym planie. Przy spowolnieniach zmniejsz rozmiar.

Ruch to okresowe przesunięcia lokalnych fragmentów rysunku. Papier pozostaje nieruchomy. Program nie rekonstruuje zasłoniętych części sceny ani anatomii. Przy silnym ruchu tło obok obiektu może się odkształcać. Detekcja twarzy jest przybliżona.

## Źródła

Z [Kreski](https://github.com/9batalion/Kreska/blob/main/index.html) pochodzą pawilon, detektor LBP z informacją licencyjną w base.js i eksport w movie.js. studio.js adaptuje metodę lokalnego kontrastu grafitu i dodaje kreskowanie, ziarno i animację.

Osobny przykład Ruch.mp4 wykorzystuje [flower.jpg](https://www.flickr.com/photos/vultilion/6056698931/) ze zbioru scikit-learn, autor podany w zbiorze jako danielbuechele, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Zmiany obejmują szkic i animację w trybie Wiatr.
