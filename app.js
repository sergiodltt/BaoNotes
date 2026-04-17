/*
 * BaoNotes — app.js
 * Aplicacion de notas con categorias
*/

// ===== CONSTANTES =====

// Definir las categorias disponibles y sus colores asociados
const CATEGORIES = ['Personal', 'Trabajo', 'Ideas', 'Urgente', 'Estudio'];

// Colores para cada categoria (usados en los graficos y etiquetas)
const CATEGORY_COLORS = {
  Personal: '#9b59b6',
  Trabajo:  '#3498db',
  Ideas:    '#f39c12',
  Urgente:  '#e74c3c',
  Estudio:  '#2ecc71'
};

// Versiones claras de los colores para el fondo de las opciones seleccionadas en el modal
const CATEGORY_LIGHT = {
  Personal: 'var(--cat-personal-light)',
  Trabajo:  'var(--cat-trabajo-light)',
  Ideas:    'var(--cat-ideas-light)',
  Urgente:  'var(--cat-urgente-light)',
  Estudio:  'var(--cat-estudio-light)'
};

// ===== ESTADO =====

// Array principal de notas. Cada nota es un objeto con id, title, content, category, createdAt y updatedAt
let notes        = [];
let activeFilter = 'Todas';
let editId       = null;
let contadorId   = 0;

// ===== LOCALSTORAGE =====

// Cargar notas del almacenamiento local
function loadNotes() {
  const saved = localStorage.getItem('baonotes_data');
  if (saved) {
    notes = JSON.parse(saved);
  }
}

// Guardar notas en el almacenamiento local
function saveNotes() {
  localStorage.setItem('baonotes_data', JSON.stringify(notes));
}

// Cargar el tema guardado
function loadTheme() {
  const saved = localStorage.getItem('baonotes_theme');
  if (saved) {
    return saved;
  }
  return 'light';
}

// Guardar el tema
function saveTheme(theme) {
  localStorage.setItem('baonotes_theme', theme);
}

// ===== FUNCIONES AUXILIARES =====

// Escapa caracteres HTML para evitar que comillas, < o > rompan el markup
// o permitan inyectar etiquetas desde el contenido del usuario
function escapeHtml(texto) {
  if (texto === null || texto === undefined) return '';
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Genera un ID unico con un contador y la fecha actual
function generarId() {
  contadorId++;
  return 'nota_' + Date.now() + '_' + contadorId;
}

// Formatea una fecha para mostrarla de forma legible
function formatearFecha(timestamp) {
  const fecha = new Date(timestamp);
  const ahora = new Date();
  const diferencia = ahora - fecha;

  // Menos de 1 minuto (60000 milisegundos)
  if (diferencia < 60000) {
    return 'Ahora';
  }
  // Menos de 1 hora (3600000 milisegundos)
  if (diferencia < 3600000) {
    const minutos = Math.floor(diferencia / 60000);
    return 'Hace ' + minutos + ' min';
  }
  // Menos de 1 dia (86400000 milisegundos)
  if (diferencia < 86400000) {
    const horas = Math.floor(diferencia / 3600000);
    return 'Hace ' + horas + 'h';
  }
  // Menos de 2 dias
  if (diferencia < 172800000) {
    return 'Ayer';
  }
  // Fecha completa
  return fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

// Funcion auxiliar para buscar una nota por su ID
function buscarNota(id) {
  for (let i = 0; i < notes.length; i++) {
    if (notes[i].id === id) {
      return notes[i];
    }
  }
  return null;
}

// Funcion auxiliar para contar notas de una categoria
function contarPorCategoria(categoria) {
  let count = 0;
  for (let i = 0; i < notes.length; i++) {
    if (notes[i].category === categoria) {
      count++;
    }
  }
  return count;
}

// ===== CRUD (Crear, Leer, Actualizar, Eliminar) =====

// Crear una nueva nota
function crearNota(titulo, contenido, categoria) {
  const nuevaNota = {
    id:        generarId(),
    title:     titulo.trim(),
    content:   contenido.trim(),
    category:  categoria,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  // Añadir al principio del array
  notes.unshift(nuevaNota);
  saveNotes();
  renderizarTodo();
  mostrarToast('Nota creada correctamente', 'ok');
}

// Editar una nota existente
function editarNota(id, titulo, contenido, categoria) {
  const nota = buscarNota(id);
  if (nota === null) return;

  nota.title     = titulo.trim();
  nota.content   = contenido.trim();
  nota.category  = categoria;
  nota.updatedAt = Date.now();

  saveNotes();
  renderizarTodo();
  mostrarToast('Nota actualizada', 'ok');
}

// Eliminar una nota (pide confirmacion primero con modal)
function eliminarNota(id) {
  mostrarConfirmacion(function() {
    const nuevasNotas = [];
    for (let i = 0; i < notes.length; i++) {
      if (notes[i].id !== id) {
        nuevasNotas.push(notes[i]);
      }
    }
    notes = nuevasNotas;
    saveNotes();
    renderizarTodo();
    mostrarToast('Nota eliminada', 'ok');
  });
}

// Modal de confirmacion para eliminar
function mostrarConfirmacion(callback) {
  const html =
    '<div class="modal-overlay" onclick="if(event.target===this)cerrarModal()">' +
      '<div class="modal" style="max-width:420px">' +
        '<div class="confirm-body">' +
          '<div class="confirm-ic">🗑️</div>' +
          '<h2 style="font-family:Fraunces,serif;font-size:22px;margin-bottom:8px">¿Eliminar esta nota?</h2>' +
          '<p>Esta acción no se puede deshacer.</p>' +
          '<p class="csub">La nota se eliminará permanentemente.</p>' +
          '<div class="confirm-acts">' +
            '<button class="btn btn-outline btn-sm" onclick="cerrarModal()">Cancelar</button>' +
            '<button class="btn btn-danger-fill btn-sm" id="cfmBtn">Eliminar</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.getElementById('modalRoot').innerHTML = html;

  document.getElementById('cfmBtn').onclick = function() {
    cerrarModal();
    callback();
  };
}

// ===== FILTRAR =====

// Filtra las notas segun la categoria activa y el texto de busqueda
function obtenerNotasFiltradas() {
  const busqueda = document.getElementById('searchInput').value.toLowerCase().trim();
  const resultado = [];

  for (let i = 0; i < notes.length; i++) {
    const nota = notes[i];

    // Comprobar si pasa el filtro de categoria
    let pasaFiltro = false;
    if (activeFilter === 'Todas') {
      pasaFiltro = true;
    } else if (nota.category === activeFilter) {
      pasaFiltro = true;
    }

    // Comprobar si pasa la busqueda de texto
    let pasaBusqueda = true;
    if (busqueda !== '') {
      const tituloMinusculas = nota.title.toLowerCase();
      const contenidoMinusculas = nota.content.toLowerCase();
      if (tituloMinusculas.indexOf(busqueda) === -1 && contenidoMinusculas.indexOf(busqueda) === -1) {
        pasaBusqueda = false;
      }
    }

    // Si pasa ambos filtros, añadir al resultado
    if (pasaFiltro && pasaBusqueda) {
      resultado.push(nota);
    }
  }

  // Ordenar por fecha de actualizacion (mas recientes primero)
  resultado.sort(function(a, b) { return b.updatedAt - a.updatedAt; });

  return resultado;
}

// ===== RENDERIZADO — Estadisticas =====

// Renderiza las estadisticas generales en la seccion correspondiente
function renderizarEstadisticas() {
  const el = document.getElementById('statsSection');
  const total = notes.length;

  // Contar notas por cada categoria
  const conteos = [];
  for (let i = 0; i < CATEGORIES.length; i++) {
    conteos.push(contarPorCategoria(CATEGORIES[i]));
  }

  // Buscar la categoria con mas notas
  let masPopular = '—';
  let maxConteo = 0;
  if (total > 0) {
    for (let i = 0; i < conteos.length; i++) {
      if (conteos[i] > maxConteo) {
        maxConteo = conteos[i];
        masPopular = CATEGORIES[i];
      }
    }
  }

  // Contar notas creadas hoy
  const hoy = new Date().toDateString();
  let creadasHoy = 0;
  for (let i = 0; i < notes.length; i++) {
    const fechaNota = new Date(notes[i].createdAt).toDateString();
    if (fechaNota === hoy) {
      creadasHoy++;
    }
  }
  
// Renderizar las tarjetas de estadisticas
  el.innerHTML =
    '<div class="stat-card">' +
      '<div class="stat-icon" style="background:rgba(230,126,34,0.06)">📝</div>' +
      '<div class="stat-value">' + total + '</div>' +
      '<div class="stat-label">Total notas</div>' +
    '</div>' +
    '<div class="stat-card">' +
      '<div class="stat-icon" style="background:rgba(52,152,219,0.08)">📂</div>' +
      '<div class="stat-value">' + CATEGORIES.length + '</div>' +
      '<div class="stat-label">Categorías</div>' +
    '</div>' +
    '<div class="stat-card">' +
      '<div class="stat-icon" style="background:rgba(46,204,113,0.08)">🏆</div>' +
      '<div class="stat-value text-value">' + masPopular + '</div>' +
      '<div class="stat-label">Más popular</div>' +
    '</div>' +
    '<div class="stat-card">' +
      '<div class="stat-icon" style="background:rgba(155,89,182,0.08)">⚡</div>' +
      '<div class="stat-value">' + creadasHoy + '</div>' +
      '<div class="stat-label">Creadas hoy</div>' +
    '</div>';
}

// ===== RENDERIZADO — Notas =====

function renderizarNotas() {
  const grid = document.getElementById('notesGrid');
  const filtradas = obtenerNotasFiltradas();

  // Actualizar el contador de notas
  if (filtradas.length === 1) {
    document.getElementById('noteCount').textContent = '1 nota';
  } else {
    document.getElementById('noteCount').textContent = filtradas.length + ' notas';
  }

  // Si no hay notas filtradas, mostrar mensaje vacio
  if (filtradas.length === 0) {
    let html = '<div class="empty-state">';
    html += '<svg width="200" height="180" viewBox="0 0 200 180" fill="none" xmlns="http://www.w3.org/2000/svg">';
    html += '<rect x="40" y="30" width="120" height="140" rx="12" fill="var(--bg-warm)" stroke="var(--border)" stroke-width="1.5"/>';
    html += '<rect x="55" y="55" width="70" height="6" rx="3" fill="var(--border)"/>';
    html += '<rect x="55" y="70" width="90" height="4" rx="2" fill="var(--border-light)"/>';
    html += '<rect x="55" y="82" width="80" height="4" rx="2" fill="var(--border-light)"/>';
    html += '<rect x="55" y="94" width="60" height="4" rx="2" fill="var(--border-light)"/>';
    html += '<circle cx="100" cy="135" r="14" fill="rgba(230,126,34,0.06)" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 3"/>';
    html += '<line x1="95" y1="135" x2="105" y2="135" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/>';
    html += '<line x1="100" y1="130" x2="100" y2="140" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/>';
    html += '</svg>';

    if (notes.length === 0) {
      html += '<h3>Empieza a crear tus notas</h3>';
      html += '<p>Pulsa el botón para crear tu primera nota</p>';
      html += '<button class="btn btn-primary" onclick="abrirModal()">Crear primera nota</button>';
    } else {
      html += '<h3>No se encontraron resultados</h3>';
      html += '<p>Prueba con otros términos o cambia el filtro</p>';
    }
    html += '</div>';
    grid.innerHTML = html;
    return;
  }

  // Generar el HTML de las tarjetas
  let html = '';
  for (let i = 0; i < filtradas.length; i++) {
    const n = filtradas[i];

    // Recortar el contenido si es muy largo
    let contenidoCorto = n.content;
    if (contenidoCorto.length > 220) {
      contenidoCorto = contenidoCorto.substring(0, 220) + '...';
    }

    // Delay de animacion para que aparezcan escalonadas
    const delay = (i * 0.05) + 's';

    html += '<article class="note-card" style="animation-delay:' + delay + '">';
    html += '<div class="note-color-bar bar-' + n.category + '"></div>';
    html += '<div class="note-body">';

    // Titulo y botones de acciones
    html += '<div class="note-header">';
    html += '<h3 class="note-title">' + escapeHtml(n.title) + '</h3>';
    html += '<div class="note-actions">';

    // Boton editar
    html += '<button class="btn-ghost btn-icon" onclick="abrirModal(\'' + n.id + '\')" title="Editar">';
    html += '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
    html += '</button>';

    // Boton eliminar
    html += '<button class="btn-ghost btn-icon" onclick="eliminarNota(\'' + n.id + '\')" title="Eliminar" style="color:var(--danger)">';
    html += '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
    html += '</button>';

    html += '</div></div>';

    // Contenido de la nota
    html += '<p class="note-content">' + escapeHtml(contenidoCorto) + '</p>';

    // Pie de la tarjeta con categoria y fecha
    html += '<div class="note-footer">';
    html += '<span class="note-cat-tag cat-' + n.category + '"><span class="cdot"></span>' + n.category + '</span>';
    html += '<span class="note-date">';
    html += '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
    html += formatearFecha(n.updatedAt);
    html += '</span>';
    html += '</div>';

    html += '</div></article>';
  }

  grid.innerHTML = html;
}

// ===== RENDERIZADO — Graficos =====

// Grafico de barras
function renderizarBarras() {
  const el = document.getElementById('barChart');

  // Contar notas por categoria y encontrar el maximo
  const conteos = [];
  let maximo = 1;
  for (let i = 0; i < CATEGORIES.length; i++) {
    const count = contarPorCategoria(CATEGORIES[i]);
    conteos.push(count);
    if (count > maximo) {
      maximo = count;
    }
  }

  // Generar las barras
  let html = '';
  for (let i = 0; i < CATEGORIES.length; i++) {
    let porcentaje = (conteos[i] / maximo) * 100;
    if (porcentaje < 4) {
      porcentaje = 4;
    }

    html += '<div class="bar-group">';
    html += '<div class="bar-val">' + conteos[i] + '</div>';
    html += '<div class="bar-track">';
    html += '<div class="bar-fill bar-' + CATEGORIES[i] + '" style="height:' + porcentaje + '%"></div>';
    html += '</div>';
    html += '<span class="bar-lbl">' + CATEGORIES[i] + '</span>';
    html += '</div>';
  }

  el.innerHTML = html;
}

// Grafico donut (circular)
function renderizarDonut() {
  const el = document.getElementById('donutChart');

  // Contar notas por categoria
  const conteos = [];
  let total = 0;
  for (let i = 0; i < CATEGORIES.length; i++) {
    const count = contarPorCategoria(CATEGORIES[i]);
    conteos.push(count);
    total += count;
  }

  // Si no hay notas, mostrar mensaje
  if (total === 0) {
    el.innerHTML = '<div style="text-align:center;width:100%;padding:40px 0"><p style="color:var(--text-dim)">Añade notas para ver la distribución</p></div>';
    return;
  }

  // Parametros del circulo SVG
  const radio = 78;
  const centroX = 100;
  const centroY = 100;
  const grosor = 24;
  const circunferencia = 2 * Math.PI * radio;
  let offset = 0;

  // Generar los arcos del donut
  let arcos = '';
  for (let i = 0; i < CATEGORIES.length; i++) {
    if (conteos[i] === 0) {
      continue; // Saltar categorias sin notas
    }

    const fraccion = conteos[i] / total;
    const longitudArco = fraccion * circunferencia;
    const hueco = circunferencia - longitudArco;

    arcos += '<circle cx="' + centroX + '" cy="' + centroY + '" r="' + radio + '" fill="none"';
    arcos += ' stroke="' + CATEGORY_COLORS[CATEGORIES[i]] + '" stroke-width="' + grosor + '"';
    arcos += ' stroke-dasharray="' + longitudArco + ' ' + hueco + '" stroke-dashoffset="' + (-offset) + '"';
    arcos += ' style="transition:all 0.6s ease"/>';

    offset += longitudArco;
  }

  // Generar la leyenda
  let leyenda = '';
  for (let i = 0; i < CATEGORIES.length; i++) {
    const porcentaje = Math.round((conteos[i] / total) * 100);

    leyenda += '<div class="leg-item">';
    leyenda += '<span class="leg-dot" style="background:' + CATEGORY_COLORS[CATEGORIES[i]] + '"></span>';
    leyenda += '<span>' + CATEGORIES[i] + '</span>';
    leyenda += '<span class="leg-pct">' + porcentaje + '%</span>';
    leyenda += '<span class="leg-count">' + conteos[i] + '</span>';
    leyenda += '</div>';
  }

  // Montar el donut completo
  el.innerHTML =
    '<div class="donut-svg-wrap">' +
      '<svg class="donut-svg" viewBox="0 0 200 200">' +
        '<circle cx="' + centroX + '" cy="' + centroY + '" r="' + radio + '" fill="none" stroke="var(--bg-warm)" stroke-width="' + grosor + '"/>' +
        arcos +
      '</svg>' +
      '<div class="donut-center">' +
        '<span class="donut-val">' + total + '</span>' +
        '<span class="donut-lbl">notas</span>' +
      '</div>' +
    '</div>' +
    '<div class="donut-legend">' + leyenda + '</div>';
}

// Renderizar toda la pagina
function renderizarTodo() {
  renderizarEstadisticas();
  renderizarNotas();
  renderizarBarras();
  renderizarDonut();
}

// ===== FILTROS =====

// Cambiar el filtro de categoria activo
function setFilter(filtro) {
  activeFilter = filtro;

  // Actualizar las clases de los botones de filtro
  const chips = document.querySelectorAll('.filter-chip');
  for (let i = 0; i < chips.length; i++) {
    if (chips[i].getAttribute('data-filter') === filtro) {
      chips[i].classList.add('active');
    } else {
      chips[i].classList.remove('active');
    }
  }

  renderizarNotas();
}

// ===== MODAL (Crear / Editar) =====

// Abre el modal para crear o editar una nota
function abrirModal(noteId) {
  editId = noteId || null;

  // Si estamos editando, buscar la nota
  let nota = null;
  if (noteId) {
    nota = buscarNota(noteId);
  }

  // Valores iniciales de los campos
  let titulo = '';
  let contenido = '';
  let catSelec = 'Personal';

  if (nota !== null) {
    titulo = nota.title;
    contenido = nota.content;
    catSelec = nota.category;
  }

  // Generar los botones de categoria
  let catHtml = '';
  for (let i = 0; i < CATEGORIES.length; i++) {
    const c = CATEGORIES[i];
    let estiloSel = '';
    let claseSel = '';

    if (c === catSelec) {
      estiloSel = 'border-color:' + CATEGORY_COLORS[c] + ';background:' + CATEGORY_LIGHT[c];
      claseSel = ' sel';
    }

    catHtml += '<div class="cat-opt' + claseSel + '" data-cat="' + c + '" onclick="seleccionarCategoria(\'' + c + '\')" style="' + estiloSel + '">';
    catHtml += '<div class="cat-circle" style="background:' + CATEGORY_COLORS[c] + '"></div>';
    catHtml += c;
    catHtml += '</div>';
  }

  // Titulo del modal
  let tituloModal = 'Nueva nota';
  let textoBoton = 'Crear nota';
  if (nota !== null) {
    tituloModal = 'Editar nota';
    textoBoton = 'Guardar cambios';
  }

  // Construir el HTML del modal
  const modalHtml =
    '<div class="modal-overlay" onclick="if(event.target===this)cerrarModal()">' +
      '<div class="modal">' +
        '<div class="modal-hdr">' +
          '<h2>' + tituloModal + '</h2>' +
          '<button class="btn-ghost btn-icon" onclick="cerrarModal()">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="fg">' +
          '<label>Título</label>' +
          '<input type="text" id="nT" placeholder="Dale un nombre a tu nota" value="' + escapeHtml(titulo) + '">' +
        '</div>' +
        '<div class="fg">' +
          '<label>Contenido</label>' +
          '<textarea id="nC" placeholder="Escribe el contenido aquí...">' + escapeHtml(contenido) + '</textarea>' +
        '</div>' +
        '<div class="fg">' +
          '<label>Categoría</label>' +
          '<div class="cat-opts">' + catHtml + '</div>' +
          '<input type="hidden" id="nCat" value="' + catSelec + '">' +
        '</div>' +
        '<div class="modal-acts">' +
          '<button class="btn btn-outline btn-sm" onclick="cerrarModal()">Cancelar</button>' +
          '<button class="btn btn-primary btn-sm" onclick="guardarModal()">' + textoBoton + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.getElementById('modalRoot').innerHTML = modalHtml;

  // Dar foco al campo de titulo
  setTimeout(function() {
    document.getElementById('nT').focus();
  }, 50);
}

// Seleccionar una categoria en el modal
function seleccionarCategoria(cat) {
  document.getElementById('nCat').value = cat;

  const opciones = document.querySelectorAll('.cat-opt');
  for (let i = 0; i < opciones.length; i++) {
    const c = opciones[i].getAttribute('data-cat');
    if (c === cat) {
      opciones[i].classList.add('sel');
      opciones[i].style.borderColor = CATEGORY_COLORS[c];
      opciones[i].style.background  = CATEGORY_LIGHT[c];
    } else {
      opciones[i].classList.remove('sel');
      opciones[i].style.borderColor = '';
      opciones[i].style.background  = '';
    }
  }
}

// Cerrar el modal
function cerrarModal() {
  document.getElementById('modalRoot').innerHTML = '';
  editId = null;
}

// Guardar la nota desde el modal (crear o editar)
function guardarModal() {
  const titulo    = document.getElementById('nT').value.trim();
  const contenido = document.getElementById('nC').value.trim();
  const categoria = document.getElementById('nCat').value;

  // Validar que los campos no esten vacios
  if (titulo === '') {
    mostrarToast('El título es obligatorio', 'err');
    document.getElementById('nT').focus();
    return;
  }
  if (contenido === '') {
    mostrarToast('El contenido es obligatorio', 'err');
    document.getElementById('nC').focus();
    return;
  }

  // Crear o editar segun corresponda
  if (editId) {
    editarNota(editId, titulo, contenido, categoria);
  } else {
    crearNota(titulo, contenido, categoria);
  }

  cerrarModal();
}

// ===== NOTIFICACIONES =====

// Muestra una notificacion temporal en la esquina
function mostrarToast(mensaje, tipo) {
  if (!tipo) {
    tipo = 'ok';
  }

  const contenedor = document.getElementById('toastBox');
  const toast = document.createElement('div');
  toast.className = 'toast ' + tipo;

  let icono = '✓';
  if (tipo === 'err') {
    icono = '!';
  }

  toast.innerHTML = '<span class="toast-ic">' + icono + '</span><span>' + mensaje + '</span>';
  contenedor.appendChild(toast);

  // Hacer que desaparezca despues de 2.8 segundos
  setTimeout(function() {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(40px)';
    toast.style.transition = '0.3s';

    // Eliminarlo del DOM despues de la animacion
    setTimeout(function() {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, 2800);
}

// ===== MODO OSCURO =====

// Cambia entre tema claro y oscuro
function cambiarTema() {
  const html = document.documentElement;
  let actual = html.getAttribute('data-theme');
  if (!actual) {
    actual = 'light';
  }

  let nuevo = 'light';
  if (actual === 'light') {
    nuevo = 'dark';
  }

  html.setAttribute('data-theme', nuevo);
  saveTheme(nuevo);

  // Cambiar el icono del boton
  const btn = document.getElementById('themeToggle');
  if (nuevo === 'dark') {
    btn.textContent = '☀️';
  } else {
    btn.textContent = '🌙';
  }
}

// Aplica el tema guardado al cargar la pagina
function aplicarTema() {
  const tema = loadTheme();
  document.documentElement.setAttribute('data-theme', tema);

  const btn = document.getElementById('themeToggle');
  if (tema === 'dark') {
    btn.textContent = '☀️';
  } else {
    btn.textContent = '🌙';
  }
}

// ===== INICIALIZACION =====

// Carga notas de ejemplo para la primera vez
function cargarDatosEjemplo() {
  notes = [
    { id: generarId(), title: 'Repasar herencia en Java', content: 'Estudiar extends, super() y sobreescritura de métodos. Hacer ejercicios con clases Animal, Perro y Gato. Revisar apuntes del profesor antes del examen del jueves.', category: 'Estudio', createdAt: Date.now() - 600000, updatedAt: Date.now() - 600000 },
    { id: generarId(), title: 'Entregar práctica MySQL', content: 'Acabar las consultas JOIN de la base de datos de la tienda. Me falta el ejercicio 4 con GROUP BY y HAVING. Entrega el viernes antes de las 14:00 en el Moodle.', category: 'Urgente', createdAt: Date.now() - 3600000, updatedAt: Date.now() - 3600000 },
    { id: generarId(), title: 'Buscar piso para el año que viene', content: 'Mirar pisos por Vallecas y Villaverde, que son más baratos. Presupuesto máximo 400 al mes. Preguntar a Héctor si quiere compartir piso para dividir gastos.', category: 'Personal', createdAt: Date.now() - 7200000, updatedAt: Date.now() - 7200000 },
    { id: generarId(), title: 'App para apuntes del instituto', content: 'Idea: hacer una app Android donde puedas subir fotos de la pizarra y te las organice por asignatura. Podría ser el proyecto final de DAM. Hablar con el tutor a ver si lo acepta.', category: 'Ideas', createdAt: Date.now() - 18000000, updatedAt: Date.now() - 18000000 },
    { id: generarId(), title: 'Ejercicios WPF pendientes', content: 'Me quedan los ejercicios 5 y 6 de la unidad de interfaces. El 5 es un formulario con validación y el 6 es binding con ObservableCollection. Hacerlos este finde sin falta.', category: 'Trabajo', createdAt: Date.now() - 86400000, updatedAt: Date.now() - 86400000 },
    { id: generarId(), title: 'Comprar material para clase', content: 'Necesito un cuaderno nuevo, bolígrafos azules y un pendrive de al menos 32GB para llevar los proyectos de Rider. Mirarlo en el Carrefour de camino a casa.', category: 'Personal', createdAt: Date.now() - 172800000, updatedAt: Date.now() - 172800000 },
    { id: generarId(), title: 'Preparar examen de Acceso a Datos', content: 'Estudiar ficheros en Java: FileReader, BufferedReader, FileWriter. También cae serialización de objetos. Hacer los ejercicios del tema 3 que son los que más le gustan al profe.', category: 'Estudio', createdAt: Date.now() - 259200000, updatedAt: Date.now() - 259200000 },
    { id: generarId(), title: 'Montar portfolio en GitHub', content: 'Subir los proyectos de Java y Android que tengo en local. Escribir un README decente para cada uno. Si queda tiempo poner una GitHub Page con el portfolio para enviarlo en prácticas.', category: 'Ideas', createdAt: Date.now() - 345600000, updatedAt: Date.now() - 345600000 },
    { id: generarId(), title: 'Repasar colecciones de Java', content: 'Estudiar ArrayList, HashMap y HashSet. Entender cuándo usar cada una. El profe dijo que en el examen cae seguro un ejercicio con ArrayList y otro con HashMap. Ver los apuntes del RA6.', category: 'Estudio', createdAt: Date.now() - 432000000, updatedAt: Date.now() - 432000000 }
  ];
  saveNotes();
}

// Se ejecuta cuando la pagina termina de cargar
document.addEventListener('DOMContentLoaded', function() {
  aplicarTema();
  loadNotes();

  // Si no hay notas guardadas, cargar las de ejemplo
  if (notes.length === 0) {
    cargarDatosEjemplo();
  }

  renderizarTodo();
});