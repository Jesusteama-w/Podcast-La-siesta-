# La Santa Siesta: app del equipo

Una web para los 6 integrantes, con estas secciones:

- **Calendario** de programas, reuniones por Meet y juntadas para grabar.
- **Tareas** que hay que hacer antes de cada evento.
- **Guiones**, con un editor tipo notas.
- **Pizarrón** para presentar ideas en la Meet.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `index.html` | Esqueleto: pantalla de entrada, barra de arriba, pestañas y diálogos vacíos. |
| `estilo.css` | Toda la parte visual: colores de la marca (verde #0B4F27, verde eléctrico #3EE06A, rosa #FF3EA5), tipografías Lilita One + Outfit y versión para teléfono. |
| `app.js` | Toda la lógica: login, guardado, secciones, editor de guiones y pizarrón. |
| `config.js` | La dirección y la clave pública del proyecto de Supabase. |
| `supabase.sql` | Crea las tablas y las reglas de seguridad en Supabase. Se corre una sola vez. |
| `vendor/supabase.js` | Librería oficial de Supabase (v2.120.0, licencia MIT), copiada acá para no depender de otra página. |

## Puesta en marcha (una sola vez, la hace Elías)

1. **Crear el proyecto.** Entrá a supabase.com con tu cuenta de GitHub o Google, tocá *New project*, ponele de nombre `la-santa-siesta`, elegí una contraseña de base y la región *South America (São Paulo)*. Es gratis.
2. **Crear las tablas.** En el menú de la izquierda, *SQL Editor* → *New query*. Pegá todo `supabase.sql` y tocá *Run*.
3. **Cerrar el registro libre.** En *Authentication* → *Sign In / Providers*, apagá **Allow new users to sign up**. Así nadie de afuera puede crearse una cuenta.
4. **Crear las 6 cuentas.** En *Authentication* → *Users* → *Add user* → *Create new user*. Cargá el mail y una contraseña de cada integrante y tildá **Auto Confirm User**.
5. **Anotar quién es quién.** Volvé al *SQL Editor* y corré la parte 6 de `supabase.sql` con los mails reales (sacale los `--` del principio). Solo esos mails pueden entrar.
6. **Conectar la app.** En *Project Settings* → *API* copiá la **Project URL** y la **anon public key**, y pegalas en `config.js`. Esa clave es pública a propósito: lo que protege los datos son las reglas de `supabase.sql`. **Nunca** pongas la `service_role key`.
7. **Para "me olvidé la contraseña"**: en *Authentication* → *URL Configuration*, poné en *Site URL* la dirección donde quedó publicada la app.

Para sumar a alguien más: creale la cuenta (paso 4) y agregá su mail (paso 5). Para sacar a alguien: borrá su fila de `miembros`.

## Cómo se guardan los datos

Todo va a una sola tabla, `docs`. Cada fila tiene `col` (la sección), `id` y `data` (el contenido en JSON). Supabase avisa en vivo cada cambio a todos los que tienen la app abierta. Si `config.js` está vacío, la app funciona en "modo prueba" y guarda solo en ese navegador.

| `col` | `data` |
|---|---|
| `eventos` | tipo (`programa` / `reunion` / `grabacion` / `otro`), titulo, fecha `AAAA-MM-DD`, hora, fin, lugar, meet, objetivo, cronograma `[{h,q,quien}]`, responsables `[]` |
| `tareas` | t (texto), done, quien, fecha, eventoId |
| `guiones` | titulo, html (limpiado con `clean()`), color, fijado, eventoId, editado, por |
| `pizarras` | titulo, creado |
| `pizarras/{id}/notas` | x, y, t, c |
| `pizarras/{id}/trazos` | c, w, p (el dibujo), t |
| `ajustes` (id `general`) | meet (link fijo del grupo) |

La tabla `miembros` (email → integrante) dice quién puede entrar y cuál de los 6 es cada uno.

## Reglas que el código respeta (no romper)

- Todo dato que escribe otra persona se muestra escapado con `esc()`. Los links solo valen si empiezan con `https://`.
- El HTML de los guiones pasa por `clean()`, que deja solo etiquetas de formato y colores.
- Se hace una escritura a la vez por documento (`S.encolar`). El guion se guarda 0,7 s después de dejar de escribir.
- Nada de `alert` ni `confirm`: se usan los diálogos propios `ask()` y `toast()`.

---

## Prompt para revisar con ChatGPT

Copien esto en ChatGPT y peguen debajo index.html, estilo.css, app.js y supabase.sql. Están en GitHub, en la carpeta `equipo/`.

```
Sos revisor de código y diseñador de interfaces. Te paso una web app hecha por otra IA (Claude) para un podcast cristiano juvenil de 6 adolescentes, "La Santa Siesta". La app tiene calendario, tareas, guiones con editor de texto enriquecido estilo Google Keep y un pizarrón colaborativo, y se usa siempre junto a Google Meet.

Restricciones técnicas (no las cambies):
- HTML + CSS + JavaScript sin frameworks; solo supabase-js y Google Fonts. Se publica como sitio estático (GitHub Pages).
- Login y datos con Supabase (supabase-js v2): tabla docs (col, id, data jsonb) con RLS por lista de miembros y Realtime. Ver supabase.sql y el objeto S en app.js.
- Prohibido alert/confirm/prompt. Todo dato compartido se escapa. Los links solo pueden ser https.

Quiero que hagas tres cosas, en este orden:
1. ERRORES: bugs reales, casos que rompen (fechas, zonas horarias, dos personas editando a la vez, teléfono), problemas de seguridad o accesibilidad. Para cada uno indicá archivo, función, qué pasa y el código corregido.
2. CONTRADECÍ: decisiones de diseño o de código que harías distinto y por qué. Sé directo, no seas complaciente.
3. INTERFAZ: propuestas visuales concretas para que se vea más juvenil y con más onda sin perder claridad (colores exactos, tamaños, íconos, animaciones). Si proponés imágenes o ilustraciones, describilas o generalas.

Respondé en español rioplatense. Separá bien las tres partes para que se las pueda pasar a Claude, que va a aplicar los cambios.
```

Después le pasan la respuesta de ChatGPT a Claude. Claude revisa cada punto: aplica los que mejoran la app y explica los que no convienen.
