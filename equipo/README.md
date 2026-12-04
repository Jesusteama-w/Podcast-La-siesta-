# La Santa Siesta: app del equipo

Una web para los 6 integrantes, con estas secciones:

- **Calendario** de programas, reuniones por Meet y juntadas para grabar.
- **Tareas** que hay que hacer antes de cada evento.
- **Guiones**, con un editor tipo notas.
- **Pizarrón** para presentar ideas en la Meet.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `index.html` | Esqueleto: barra de arriba, pestañas y diálogos vacíos. |
| `estilo.css` | Toda la parte visual: colores de la marca (verde #0B4F27, verde eléctrico #3EE06A, rosa #FF3EA5), tipografías Lilita One + Outfit y versión para teléfono. |
| `app.js` | Toda la lógica: guardado, secciones, editor de guiones y pizarrón. |

## Cómo se guardan los datos

La app se publica como artefacto de Claude. Usa la base compartida del artefacto con `claude.use("db")`, que se sincroniza en vivo entre todos. Si no hay base, por ejemplo al abrir el archivo en la compu, guarda solo en ese navegador en "modo prueba".

| Ruta | Contenido |
|---|---|
| `eventos/{id}` | tipo (`programa` / `reunion` / `grabacion` / `otro`), titulo, fecha `AAAA-MM-DD`, hora, fin, lugar, meet, objetivo, cronograma `[{h,q,quien}]`, responsables `[]` |
| `tareas/{id}` | t (texto), done, quien, fecha, eventoId |
| `guiones/{id}` | titulo, html (limpiado con `clean()`), color, fijado, eventoId, editado, por |
| `pizarras/{id}` | titulo, creado. Debajo van `notas/{id}` `{x,y,t,c}` y `trazos/{id}` `{c,w,p,t}` |
| `ajustes/general` | meet (link fijo del grupo) |
| `data/users/<id>/perfil` | integrante elegido en "¿Quién sos?" (privado de cada persona) |

**Login:** cada persona entra con su cuenta de Claude. Para que pueda escribir, el dueño la comparte desde el menú Compartir como **Colaborador**. Con permiso solo para mirar, la app avisa y no deja cambiar nada.

## Reglas que el código respeta (no romper)

- Todo dato que escribe otra persona se muestra escapado con `esc()`. Los links solo valen si empiezan con `https://`.
- El HTML de los guiones pasa por `clean()`, que deja solo etiquetas de formato y colores.
- Se hace una escritura a la vez por documento (`S.encolar`). El guion se guarda 0,7 s después de dejar de escribir.
- Nada de `alert` ni `confirm`: se usan los diálogos propios `ask()` y `toast()`.

---

## Prompt para revisar con ChatGPT

Copien esto en ChatGPT y peguen debajo los tres archivos. Están en GitHub, en la carpeta `equipo/`.

```
Sos revisor de código y diseñador de interfaces. Te paso una web app hecha por otra IA (Claude) para un podcast cristiano juvenil de 6 adolescentes, "La Santa Siesta". La app tiene calendario, tareas, guiones con editor de texto enriquecido estilo Google Keep y un pizarrón colaborativo, y se usa siempre junto a Google Meet.

Restricciones técnicas (no las cambies):
- HTML + CSS + JavaScript sin frameworks ni librerías externas (solo Google Fonts).
- Los datos se guardan con claude.use("db"), una API tipo Firestore: collection().doc().set/delete/onSnapshot.
- Prohibido alert/confirm/prompt. Todo dato compartido se escapa. Los links solo pueden ser https.

Quiero que hagas tres cosas, en este orden:
1. ERRORES: bugs reales, casos que rompen (fechas, zonas horarias, dos personas editando a la vez, teléfono), problemas de seguridad o accesibilidad. Para cada uno indicá archivo, función, qué pasa y el código corregido.
2. CONTRADECÍ: decisiones de diseño o de código que harías distinto y por qué. Sé directo, no seas complaciente.
3. INTERFAZ: propuestas visuales concretas para que se vea más juvenil y con más onda sin perder claridad (colores exactos, tamaños, íconos, animaciones). Si proponés imágenes o ilustraciones, describilas o generalas.

Respondé en español rioplatense. Separá bien las tres partes para que se las pueda pasar a Claude, que va a aplicar los cambios.
```

Después le pasan la respuesta de ChatGPT a Claude. Claude revisa cada punto: aplica los que mejoran la app y explica los que no convienen.
