# La Santa Siesta · Guion modelo del vivo

Basado en la estructura de *La Previa #38*. Copien este archivo para cada vivo y completen lo que está en _cursiva_.

**Vivo #__ · _Tema del día_ · _Día y fecha_ · _Hora de inicio a hora de fin_ · sala de espera 10 min antes**

Invitados (si hay): _Nombre (a qué se dedica)_

## Equipo y colores

| Integrante | Color | En este vivo |
| --- | --- | --- |
| Elías Isaac Martínez de los Santos | Rosa `#FF3EA5` | Moderación |
| Florencia Ailén Ludueña (Flor) | Verde `#3EE06A` | Producción, panel y humor |
| Tiago Romero Vesco | Azul `#4A7BE0` | Técnica (OBS), panel y humor |
| Melanie Estefanía Peralta (Mel) | Naranja `#FF8A2A` | Panel y humor |
| Candela Zapellas (Cande) | Lila `#A98BFF` | Panel |
| Antonella Luz Marto (Anto) | Amarillo `#FFD23F` | Panel |

Dirección creativa: Elías y Flor. Sugerencia: mientras Elías modera, Tiago queda a cargo de la consola, así nadie hace dos cosas a la vez. Quién lee el chat y lanza las encuestas lo decide producción en cada vivo.

Gráficos: cada `[GRÁFICO]` indica qué archivo de la carpeta `obs/` va al aire.

---

## 0 · Sala de espera

- [GRÁFICO] `empezamos.html?min=10`
- [ ] ENCUESTA · _Pregunta del día_ · _Opción 1 / Opción 2 / Opción 3 / Opción 4_

## 1 · Presentación + ping-pong

- [GRÁFICO] `intro.html`
- **ELÍAS** ¡Buenas, siesteros! Bienvenida y en una frase de qué va el vivo de hoy. Da pie a cada integrante.
- [GRÁFICO] `zocalo.html?p=...` de cada uno cuando se presenta.
- **PANEL** Cada uno se presenta con _una consigna corta del día_ (por ejemplo: su versículo favorito, o qué haría con una siesta de tres horas).
- [GRÁFICO] `segmento.html?t=Ping-pong`
- **ELÍAS** ¡Arranca el ping-pong! Preguntas rápidas: _pregunta 1_ · _pregunta 2_ · _pregunta 3_
- [ ] CHAT · ¡Respondé vos también en el chat!
- [ ] RECAP · Recordar de qué va el vivo y dar pie al Top 3.
- [GRÁFICO] `segmento.html?t=Top 3&sub=Puesto 3`
- **HUMOR (Flor, Tiago o Mel)** Entra, presenta el PUESTO 3 del Top 3 _de qué_ y sale.

## 2 · Debate

- [GRÁFICO] `segmento.html?t=Debate`
- **ELÍAS** Abre el debate con _un post, una noticia o un video_ (técnica lo muestra). Pregunta: _..._
- **PANEL** _Dato o noticia que sostiene el tema (con fuente)._
- [ ] ENCUESTA · _..._
- **PANEL** _Versículo que ilumina el tema y la pregunta que abre._
- [GRÁFICO] `segmento.html?t=Confesiones`
- **PANEL** RONDA DE CONFESIONES · _consigna_. Confiesa primero quien la tira; después el resto y el chat.
- [GRÁFICO] `segmento.html?t=Recap&sub=Si recién te sumás`
- [ ] RECAP · Si recién te sumás, estamos hablando de _..._
- [GRÁFICO] `segmento.html?t=Top 3&sub=Puesto 2`
- **HUMOR** PUESTO 2 del Top 3.

## 3 · Fe / testimonios

- [ ] RECAP · Quiénes somos, de qué hablamos y pedir la suscripción.
- **ELÍAS** _¿Cómo te encontró Jesús? ¿Qué cambió en cómo te ves?_
- **PANEL** _Preguntas de testimonio._
- [ ] Comentar resultados de la encuesta.
- [GRÁFICO] `segmento.html?t=Top 3&sub=Puesto 1`
- **HUMOR** PUESTO 1 del Top 3.

## 4 · Cierre

- [ ] RECAP · Hoy hablamos de _..._
- **ELÍAS** Llamado a la acción: compartí el vivo, _invitación de la semana_.
- [GRÁFICO] `cierre.html?prox=Día y hora`

Si hay una pausa técnica en cualquier momento: [GRÁFICO] `pausa.html`.
