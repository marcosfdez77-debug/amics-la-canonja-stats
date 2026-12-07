# Amics La Canonja · Estadísticas de balonmano

App web para apuntar estadísticas de balonmano en directo desde el móvil (equipos Juvenil y Senior):
goles, tiros por zona, paradas del portero, exclusiones, rivales por dorsal, resumen y exportación a Excel.

- Funciona en cualquier móvil desde el navegador y se puede instalar como app ("Añadir a pantalla de inicio").
- Si se va la cobertura, sigue funcionando: guarda en el móvil y sube los datos al volver la señal.
- Varias personas pueden apuntar el mismo partido a la vez.
- Datos en Supabase (gratis). Solo entran los usuarios dados de alta en Supabase > Authentication > Users.

## Instalación de la base de datos
1. Crear proyecto en Supabase (región Irlanda).
2. SQL Editor: pegar `supabase/instalar.sql` y pulsar Run.
3. Poner la Project URL y la clave publishable en `config.js`.

## Publicación
GitHub Pages desde la rama `main`, carpeta raíz.
