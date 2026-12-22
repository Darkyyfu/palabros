# Palabros

Juego de adivinar palabras en español. Funciona en el navegador, se instala como app y no necesita conexión tras la primera carga.

- De 4 a 8 letras; 6, 8, 10 o ilimitados intentos.
- Tres niveles de solución: común, amplia y diccionario completo.
- Tildes opcionales al escribir. La Ñ es una letra propia y la Ü equivale a la U.

## Palabras

| Letras | Común | Amplia | Completo | Intentos distintos (sin tildes) |
|---|---|---|---|---|
| 4 | 500 | 987 | 3.473 | 2.535 |
| 5 | 900 | 2.034 | 12.037 | 9.127 |
| 6 | 1.000 | 2.835 | 27.679 | 21.628 |
| 7 | 1.000 | 3.418 | 52.906 | 43.321 |
| 8 | 1.000 | 3.450 | 80.854 | 68.381 |

Los archivos de `datos/` son una obra derivada de:

- **[RLA-ES](https://github.com/sbosio/rla-es)**, diccionario ortográfico de LibreOffice, de Santiago Bosio y colaboradores. Licencia GPL v3, LGPL v3 o MPL 1.1, a elegir; aquí se usa la GPL v3. Se han unido sus 23 variantes regionales, se han generado las formas flexionadas y se han quitado nombres propios y siglas.
- **[FrequencyWords](https://github.com/hermitdave/FrequencyWords)**, de Hermit Dave, a partir de OpenSubtitles 2018. Contenido con licencia CC BY-SA 4.0. Solo se usa para decidir qué palabras son comunes.

`herramientas/generar.ps1` vuelve a crear las listas. En `herramientas/excluidas.txt` y `herramientas/sin_flexion_permitidas.txt` está la revisión manual de los niveles "común" y "amplia".

## Desarrollo

Sin dependencias ni compilación. Hace falta un servidor web local. Las pruebas están en `herramientas/pruebas.html`. Al cambiar cualquier archivo de la app, sube `VERSION` en `sw.js` para que los dispositivos se actualicen.

## Licencia

[GPL v3](LICENSE).
