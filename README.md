# BaoNotes — Aplicación de Notas

Prueba técnica Aplicación de Notas **Baobab Soluciones**.
Aplicación web de notas con categorías, gráficos estadísticos y almacenamiento local.

---

## Demo

Abrir `index.html` directamente en el navegador. No requiere servidor ni instalación.

---

## Funcionalidades

- **Crear notas** con título, contenido y categoría
- **Editar** cualquier nota existente desde su tarjeta
- **Eliminar** notas con un modal de confirmación
- **Filtrar** por categoría mediante botones de chips
- **Buscar** en tiempo real por título o contenido
- **Gráfico de barras** con el número de notas por categoría
- **Gráfico donut** con la distribución porcentual
- **Tarjetas de estadísticas** (total, categorías, más popular, creadas hoy)
- **Modo oscuro** con un botón flotante, persistente entre sesiones
- **Almacenamiento local** con `localStorage` (las notas se conservan al cerrar el navegador)
- **Diseño responsive** adaptado a móvil, tableta y escritorio

---

## Categorías

Cada nota pertenece a una de estas cinco categorías, cada una con un color propio:

| Categoría | Color       |
|-----------|-------------|
| Personal  | Morado      |
| Trabajo   | Azul        |
| Ideas     | Naranja     |
| Urgente   | Rojo        |
| Estudio   | Verde       |

---

## Tecnologías utilizadas

- **HTML5** — estructura semántica de la página
- **CSS3** — diseño, variables, animaciones y responsive con media queries
- **JavaScript (ES6)** — lógica completa sin frameworks ni librerías externas
- **localStorage** — persistencia de datos en el navegador
- **Google Fonts** — fuentes Outfit y Fraunces
- **SVG** — gráficos y los iconos de la interfaz dibujados a mano

No se han utilizado frameworks como React, Vue o Angular, ni librerías de gráficos como Chart.js o D3.js. Todo está implementado desde cero en JavaScript y SVG puro.

---

## Estructura de archivos

```
BaoNotes/
├── index.html    → Estructura HTML de la aplicación
├── styles.css    → Todos los estilos: variables, componentes y responsive
├── app.js        → Lógica completa: CRUD, filtros, gráficos, modal y localStorage
└── README.md     → Este archivo (información del proyecto)
```

---

## Cómo funciona por dentro

### Almacenamiento de notas

Las notas se guardan en `localStorage` como un array de objetos JSON. Cada nota tiene esta estructura:

```json
{
  "id": "nota_1713000000000_1",
  "title": "Repasar herencia en Java",
  "content": "Estudiar extends, super() y sobreescritura de métodos...",
  "category": "Estudio",
  "createdAt": 1713000000000,
  "updatedAt": 1713000000000
}
```

### Flujo principal

1. Al cargar la página, `DOMContentLoaded` llama a `loadNotes()` para leer el localStorage
2. Si no hay notas guardadas, se cargan unas notas de ejemplo
3. `renderizarTodo()` actualiza las estadísticas, las tarjetas y los gráficos
4. Cada acción del usuario (crear, editar, eliminar, filtrar, buscar) llama de nuevo a las funciones de renderizado necesarias

### Gráficos

Los gráficos se construyen con HTML y SVG puros:

- **Barras** (`renderizarBarras`): divs con altura proporcional al valor máximo
- **Donut** (`renderizarDonut`): círculos SVG con `stroke-dasharray` para dibujar cada arco

---

## Autor

**Sergio de la Torre Torrente**
Prueba técnica Aplicación de Notas — Baobab Soluciones