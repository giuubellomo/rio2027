// Itinerario: días del viaje y sus actividades (RF-12 a RF-16).
// Cada día es una línea de tiempo con las actividades y las reservas (vuelos, traslados, check-in y check-out),
// los huecos libres y arriba lo que no tiene hora como pendientes para tildar.
import { html, useState, useEffect, useRef } from '../vendor/preact-htm.js';
import { guardar, borrar, nuevoId, db } from '../db.js';
import { Avatar, BotonAgregar, BotonBorrar, CampoDuracion, Flecha, Hoja, TituloPestanas, useLive, usePedidoAgregar, usePersonas, useViaje } from '../ui.js';
import { diasDelViaje, fechaLarga, horaMas, hoyISO, normalizar, partesDia, porFechaHora, textoDuracion } from '../util.js';
import { useReservas } from './reservas.js';
import { CampoUbicacion, linkDelCelu, tieneUbicacion } from '../lugares.js';

export const CATEGORIAS = {
  Playa: 'var(--celeste)',
  Comida: 'var(--coral)',
  Paseo: 'var(--menta)',
  Noche: 'var(--lila)',
  Viaje: 'var(--amarillo)',
  Otro: 'var(--blanco)',
};

export function useEventos() {
  return useLive(async () => (await db.Itinerario.toArray()).filter((e) => !e.deleted).sort(porFechaHora), [], []);
}

/** "Todas" si no eligieron a nadie o si van todas; si no, los nombres. */
export function quienesVan(evento, personas) {
  const ids = evento.participantes || [];
  const van = personas.filter((p) => ids.includes(p.id));
  if (!van.length || van.length === personas.length) return 'Todas';
  return van.map((p) => p.nombre).join(', ');
}

export function Itinerario({ sub }) {
  const viaje = useViaje();
  const eventos = useEventos();
  const reservas = useReservas();
  const personas = usePersonas();
  const dias = diasDelViaje(viaje);
  const hoy = hoyISO();
  const [elegido, setElegido] = useState(null);
  const [editando, setEditando] = useState(null);
  // Se puede abrir en un día puntual: #/itinerario/2027-01-19
  const dia = [elegido, sub, hoy].find((d) => dias.includes(d)) || dias[0];
  const delDia = eventos.filter((e) => e.fecha === dia);
  const linea = lineaDelDia(dia, delDia.filter((e) => e.hora), reservas);
  const pendientes = delDia.filter((e) => !e.hora);
  const noche = dondeDormimos(reservas, dia);
  const cuantos = (d) => eventos.filter((e) => e.fecha === d).length + lineaDelDia(d, [], reservas).length;
  // Actividades que quedaron fuera de las fechas del viaje (si se cambiaron en Ajustes).
  const fuera = dias.length ? eventos.filter((e) => !dias.includes(e.fecha)) : [];
  usePedidoAgregar('itinerario', () => setEditando({ fecha: dia }));

  const tira = useRef(null);
  useEffect(() => {
    tira.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [dia]);

  if (viaje && !dias.length) {
    return html`
      <header class="titulo-pantalla"><${TituloPestanas} actual="itinerario" /></header>
      <main class="contenido">
        <a class="tarjeta fila-link" href="#/ajustes" style="background:var(--coral)">
          <div class="texto"><p class="titulo">Faltan las fechas del viaje</p><p class="sub">Cargalas en Ajustes y aparecen los días.</p></div>
          <${Flecha} />
        </a>
      </main>`;
  }

  return html`
    <header class="titulo-pantalla con-boton">
      <div><p class="chico">${viaje?.nombre || 'Brasil 2027'}</p><${TituloPestanas} actual="itinerario" /></div>
      <${BotonAgregar} etiqueta="Agregar actividad" onClick=${() => setEditando({ fecha: dia })} />
    </header>
    <div class="tira-dias" role="group" aria-label="Días" ref=${tira}>
      ${dias.map((d) => {
        const { dia: semana, num } = partesDia(d);
        return html`<button type="button" aria-pressed=${d === dia ? 'true' : 'false'} aria-label=${fechaLarga(d)} onClick=${() => setElegido(d)}>
          <span class="semana">${semana}</span><span class="num">${num}</span>
          <span class="puntos" aria-hidden="true">${Array.from({ length: Math.min(4, cuantos(d)) }, () => html`<i></i>`)}</span>
          ${d === hoy && html`<span class="hoy" aria-hidden="true"></span>`}
        </button>`;
      })}
    </div>
    <div class="fila-titulo-dia">
      <p class="titulo-dia">${fechaLarga(dia)}${apodoDia(dias, dia)}</p>
      ${delDia.length > 0 && html`<a class="boton-borde" href=${'#/mapa/' + dia}>Ver en el mapa</a>`}
    </div>
    ${noche && html`<a class="contexto-dia" href="#/reservas">
      <span class="ciudad">${ciudad(noche)}</span>
      <span><span class="suave">Dormimos en</span> ${noche.titulo}</span>
    </a>`}
    <main class="contenido">
      ${pendientes.length > 0 && html`<section class="pendientes" aria-label="Pendientes del día, sin hora">
        <p class="rotulo-pendientes">Pendientes del día · sin hora</p>
        ${pendientes.map((e) => html`<${Pendiente} key=${e.id} e=${e} personas=${personas} alEditar=${() => setEditando(e)} />`)}
      </section>`}
      ${linea.length > 0 && html`<ol class="linea">
        ${conHuecos(linea).map((it) => html`<li class=${'item-linea' + (it.hueco ? ' hueco' : '')} key=${it.clave}>
          <span class="hora-linea">${it.hora || '—'}${it.fin && html`<small>– ${it.fin}</small>`}</span>
          <span class="punto-linea" aria-hidden="true"></span>
          ${it.hueco
            ? html`<a class="tarjeta-hueco" href="#/ideas"><span><b>${textoDuracion(it.libres)} libres</b></span><span class="boton-borde">Ver ideas</span></a>`
            : it.reserva
              ? html`<${TarjetaReservaDia} it=${it} />`
              : html`<${TarjetaEvento} e=${it.evento} personas=${personas} alEditar=${() => setEditando(it.evento)} />`}
        </li>`)}
      </ol>`}
      ${viaje && delDia.length === 0 && linea.length === 0 && html`
        <section class="tarjeta grande vacio" style="background:var(--amarillo)">
          <p class="titulo-vacio">Día libre</p>
          <p>Agendá una de las ideas más votadas o agregá algo con el +.</p>
          <a class="boton chico" href="#/ideas">Ver ideas</a>
        </section>`}
      ${fuera.length > 0 && html`
        <section class="seccion">
          <h2>Fuera de las fechas</h2>
          <p class="nota">Estas actividades quedaron afuera porque cambiaron las fechas del viaje. Editalas para moverlas a un día.</p>
          ${fuera.map((e) => html`<button type="button" class="boton-borde" style="justify-content:flex-start" onClick=${() => setEditando(e)}>${e.titulo}</button>`)}
        </section>`}
    </main>
    ${editando && html`<${FormEvento} evento=${editando} dias=${dias} personas=${personas} alCerrar=${() => setEditando(null)} />`}
  `;
}

function apodoDia(dias, dia) {
  if (dia === dias[0]) return ' · Llegada';
  if (dias.length > 1 && dia === dias[dias.length - 1]) return ' · Vuelta';
  return '';
}

// ───────── Línea de tiempo ─────────

const minutos = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Actividades con hora + reservas del día, ordenadas por hora. */
function lineaDelDia(dia, eventos, reservas) {
  const items = eventos.map((e) => ({ clave: e.id, hora: e.hora, duracion: e.duracion, fin: e.duracion ? horaMas(e.hora, e.duracion) : '', evento: e }));
  for (const r of reservas) {
    if (r.tipo === 'alojamiento') {
      if (r.fecha === dia) items.push({ clave: r.id + ':in', hora: r.hora || '', reserva: r, que: 'Check-in' });
      if (r.fechaFin === dia) items.push({ clave: r.id + ':out', hora: '', reserva: r, que: 'Check-out' });
    } else if (r.fecha === dia) {
      items.push({ clave: r.id, hora: r.hora || '', duracion: r.duracion, reserva: r, que: r.tipo === 'traslado' ? 'Traslado' : 'Vuelo' });
    }
  }
  // Sin hora: los check-out van al principio del día y lo demás al final.
  const orden = (it) => (it.hora ? minutos(it.hora) : it.que === 'Check-out' ? -1 : 1440);
  return items.sort((x, y) => orden(x) - orden(y));
}

/** Mete los huecos de 2 horas o más entre una cosa y la siguiente. Sin duración, se cuenta una hora. */
function conHuecos(linea) {
  const salida = [];
  let finAnterior = null;
  for (const it of linea) {
    if (it.hora && finAnterior != null) {
      const libres = minutos(it.hora) - finAnterior;
      if (libres >= 120) {
        const h = Math.floor(finAnterior / 60);
        const m = finAnterior % 60;
        salida.push({ clave: 'hueco-' + it.clave, hueco: true, libres, hora: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` });
      }
    }
    salida.push(it);
    if (it.hora) finAnterior = Math.max(finAnterior ?? 0, minutos(it.hora) + (it.duracion || 60));
  }
  return salida;
}

/** El alojamiento de esa noche: ya hicieron el check-in y todavía no el check-out. */
function dondeDormimos(reservas, dia) {
  return reservas.filter((r) => r.tipo === 'alojamiento' && r.fecha && r.fecha <= dia && (!r.fechaFin || dia < r.fechaFin)).pop();
}

/** El viaje es entre Río y Búzios: si el alojamiento dice Búzios, es Búzios. */
function ciudad(r) {
  return /buzios/.test(normalizar([r.titulo, r.direccion, r.detalle].join(' '))) ? 'Búzios' : 'Río';
}

const ICONOS = { Vuelo: '✈', Traslado: '🚐', 'Check-in': '🛏', 'Check-out': '🧳' };

function TarjetaReservaDia({ it }) {
  const r = it.reserva;
  const sub = it.que === 'Vuelo' && r.duracion ? 'Llega ' + horaMas(r.hora, r.duracion)
    : it.que === 'Traslado' && r.duracion ? textoDuracion(r.duracion) + ' aprox.'
    : it.que === 'Check-in' || it.que === 'Check-out' ? r.direccion : r.detalle;
  return html`<a class="tarjeta-dia es-reserva" href="#/reservas">
    <div class="cuerpo">
      <div class="chips">
        <span class="chip oscuro"><span aria-hidden="true">${ICONOS[it.que]} </span>${it.que}</span>
        ${r.codigo && it.que !== 'Check-out' && html`<span class="codigo-chico">${r.codigo}</span>`}
      </div>
      <p class="titulo-dia-item">${r.titulo}</p>
      ${sub && html`<p class="sub-dia-item">${sub}</p>`}
    </div>
  </a>`;
}

function TarjetaEvento({ e, personas, alEditar }) {
  const maps = linkDelCelu(e);
  const color = CATEGORIAS[e.categoria] || CATEGORIAS.Otro;
  const quien = quienesVan(e, personas);
  return html`<article class=${'tarjeta-dia' + (color === CATEGORIAS.Otro ? ' borde' : '')} style=${'background:' + color}>
    <button type="button" class="tocar-editar" aria-label=${'Editar ' + e.titulo} onClick=${alEditar}></button>
    <div class="cuerpo">
      ${(e.categoria || e.ideaId) && html`<div class="chips">
        ${e.categoria && html`<span class="chip suave">${e.categoria}</span>`}
        ${e.ideaId && html`<span class="chip suave">Votada en Ideas</span>`}
      </div>`}
      <h2 class="titulo-dia-item">${e.titulo}</h2>
      <p class="sub-dia-item">${[e.lugar, quien].filter(Boolean).join(' · ')}</p>
    </div>
    ${maps && html`<a class="flecha-link" href=${maps} target="_blank" rel="noopener" aria-label=${'Abrir ' + (e.lugar || e.titulo) + ' en Maps'}><${Flecha} /></a>`}
  </article>`;
}

/** Actividad sin hora: se tilda cuando ya está hecha. */
function Pendiente({ e, personas, alEditar }) {
  const tildar = () => guardar('Itinerario', { ...e, hecho: !e.hecho });
  return html`<div class=${'pendiente' + (e.hecho ? ' hecho' : '')}>
    <button type="button" class="casilla" role="checkbox" aria-checked=${e.hecho ? 'true' : 'false'} aria-label=${e.titulo} onClick=${tildar}>
      ${e.hecho && html`<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10" /></svg>`}
    </button>
    <button type="button" class="texto-pendiente" onClick=${alEditar}>
      ${e.titulo}<span class="quien"> · ${[e.duracion && textoDuracion(e.duracion), quienesVan(e, personas)].filter(Boolean).join(' · ')}</span>
    </button>
  </div>`;
}

function FormEvento({ evento, dias, personas, alCerrar }) {
  const nuevo = !evento.id;
  const [form, setForm] = useState({
    fecha: evento.fecha || dias[0] || '',
    hora: evento.hora || '',
    titulo: evento.titulo || '',
    categoria: evento.categoria || '',
    lugar: evento.lugar || '',
    mapsUrl: evento.mapsUrl || '',
    lat: evento.lat ?? null,
    lng: evento.lng ?? null,
    participantes: evento.participantes || [],
    duracion: evento.duracion || null,
  });
  const [error, setError] = useState('');
  const cambiar = (campo) => (e) => {
    setForm({ ...form, [campo]: e.currentTarget.value });
    setError('');
  };
  const alternar = (id) => {
    const p = form.participantes;
    setForm({ ...form, participantes: p.includes(id) ? p.filter((x) => x !== id) : [...p, id] });
  };
  // Si la fecha guardada quedó fuera del viaje, se ofrece igual para no perderla.
  const opcionesDia = dias.includes(form.fecha) || !form.fecha ? dias : [form.fecha, ...dias];

  async function enviar(e) {
    e.preventDefault();
    const titulo = form.titulo.trim();
    if (!titulo) return setError('Poné qué van a hacer.');
    if (!form.fecha) return setError('Elegí el día.');
    const mapsUrl = form.mapsUrl.trim();
    if (mapsUrl && !/^https?:\/\//i.test(mapsUrl)) return setError('El link de Maps tiene que empezar con https://');
    // Si marcaron a todas, se guarda vacío: así las que se sumen después también quedan incluidas.
    const participantes = form.participantes.length === personas.length ? [] : form.participantes.filter((id) => personas.some((p) => p.id === id));
    await guardar('Itinerario', {
      ...evento,
      id: evento.id || nuevoId(),
      fecha: form.fecha,
      hora: form.hora,
      titulo,
      categoria: form.categoria,
      lugar: form.lugar.trim(),
      mapsUrl,
      lat: tieneUbicacion(form) ? form.lat : null,
      lng: tieneUbicacion(form) ? form.lng : null,
      participantes,
      duracion: form.duracion,
      ideaId: evento.ideaId || '',
      hecho: !!evento.hecho,
      deleted: false,
    });
    alCerrar();
  }

  async function eliminar() {
    await borrar('Itinerario', evento);
    alCerrar();
  }

  return html`<${Hoja} titulo=${nuevo ? 'Nueva actividad' : 'Editar actividad'} alCerrar=${alCerrar}>
    <form class="formulario" onSubmit=${enviar}>
      <div class="campo">
        <label for="e-titulo">Qué</label>
        <input id="e-titulo" class="entrada" type="text" maxlength="80" placeholder="Atardecer en Arpoador" value=${form.titulo} onInput=${cambiar('titulo')} />
      </div>
      <div class="dos-columnas">
        <div class="campo">
          <label for="e-dia">Día</label>
          <select id="e-dia" class="entrada" value=${form.fecha} onChange=${cambiar('fecha')}>
            ${opcionesDia.map((d) => { const { dia, num } = partesDia(d); return html`<option value=${d}>${dia} ${num}</option>`; })}
          </select>
        </div>
        <div class="campo">
          <label for="e-hora">Hora</label>
          <input id="e-hora" class="entrada" type="time" value=${form.hora} onInput=${cambiar('hora')} />
        </div>
      </div>
      <${CampoDuracion} id="e-dur" valor=${form.duracion} alCambiar=${(duracion) => setForm({ ...form, duracion })} />
      <div class="campo">
        <span class="rotulo-campo" id="e-cat">Categoría</span>
        <div class="opciones" role="radiogroup" aria-labelledby="e-cat">
          ${Object.entries(CATEGORIAS).map(([nombre, color]) => html`
            <button type="button" role="radio" aria-checked=${form.categoria === nombre ? 'true' : 'false'} style=${'--color:' + color}
              onClick=${() => setForm({ ...form, categoria: form.categoria === nombre ? '' : nombre })}>${nombre}</button>`)}
        </div>
      </div>
      <${CampoUbicacion} valor=${form} pista=${form.titulo} alCambiar=${(cambio) => setForm(cambio)} />
      ${personas.length > 1 && html`
        <div class="campo">
          <span class="rotulo-campo" id="e-quien">Quiénes van</span>
          <div class="opciones" role="group" aria-labelledby="e-quien">
            ${personas.map((p) => html`
              <button type="button" class="persona-chip" aria-pressed=${form.participantes.includes(p.id) ? 'true' : 'false'} onClick=${() => alternar(p.id)}>
                <${Avatar} persona=${p} tam=${28} />${p.nombre}
              </button>`)}
          </div>
          <p class="ayuda">Si no marcás a nadie, van todas.</p>
        </div>`}
      ${error && html`<p class="error" role="alert">${error}</p>`}
      <button class="boton" type="submit">Guardar</button>
      ${!nuevo && html`<${BotonBorrar} que="la actividad" onBorrar=${eliminar} />`}
    </form>
  <//>`;
}
