// Controles de diseño y accesibilidad que se corren en cada captura (brief, sección 11).
// Los usan test/verificar.mjs y test/verificar-carga.mjs.

import { AxeBuilder } from '@axe-core/playwright';

/** Devuelve chequeosDePagina(page, ctx), que anota problemas con `falla` y `avisos`. */
export function crearChequeos(falla, avisos) {
  async function chequeosDePagina(page, ctx) {
    const r = await page.evaluate(() => {
      const visible = (el) => {
        const s = getComputedStyle(el);
        const b = el.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0 && b.height > 0 && !el.closest('[hidden]');
      };
      const out = { scroll: null, acciones: [], textos: [], tactiles: [] };

      const ancho = document.documentElement.clientWidth;
      const sw = document.scrollingElement.scrollWidth;
      if (sw > ancho + 1) out.scroll = `scrollWidth ${sw} > ${ancho}`;

      // Botón primario a la derecha, secundario a la izquierda.
      for (const fila of document.querySelectorAll('.acciones')) {
        if (!visible(fila)) continue;
        const btns = [...fila.children].filter((b) => b.matches('.btn') && visible(b));
        const esPrimario = (b) => /btn--(relleno|peligro)/.test(b.className);
        btns.forEach((b, i) => {
          if (i < btns.length - 1 && esPrimario(b)) out.acciones.push(`primario que no es el último: "${b.textContent.trim()}"`);
        });
        if (btns.length >= 2) {
          const xs = btns.map((b) => b.getBoundingClientRect().left);
          if (!xs.every((x, i) => i === 0 || x > xs[i - 1])) out.acciones.push(`orden visual distinto del DOM en "${fila.getAttribute('aria-label')}"`);
          if (!esPrimario(btns.at(-1))) out.acciones.push(`la acción de la derecha no es primaria: "${btns.at(-1).textContent.trim()}"`);
        }
        // Compact: la barra fija reparte el ancho en partes iguales.
        if (fila.classList.contains('acciones--fija') && getComputedStyle(fila).position === 'fixed') {
          const ws = btns.map((b) => Math.round(b.getBoundingClientRect().width));
          if (Math.max(...ws) - Math.min(...ws) > 1) out.acciones.push(`barra fija con anchos distintos: ${ws.join(', ')}`);
          const disponible = fila.clientWidth - parseFloat(getComputedStyle(fila).paddingLeft) - parseFloat(getComputedStyle(fila).paddingRight);
          const usado = ws.reduce((a, b) => a + b, 0) + 8 * (ws.length - 1);
          if (Math.abs(disponible - usado) > 2) out.acciones.push(`barra fija sin ocupar todo el ancho (${usado} de ${disponible})`);
        }
      }

      // Textos que usan todo el ancho de su contenedor (bloques dentro de columnas, tarjetas y diálogos).
      const sel = '.pagina > p, .pagina > h2, .tarjeta__cuerpo > p, .tarjeta__cuerpo > h2, .vacio__titulo, .vacio__texto, .dialogo__contenido > p, .datos dd, .seccion > p, .seccion > h2';
      for (const el of document.querySelectorAll(sel)) {
        if (!visible(el)) continue;
        const cs = getComputedStyle(el);
        if (cs.maxWidth !== 'none') out.textos.push(`max-width ${cs.maxWidth} en "${el.textContent.trim().slice(0, 40)}"`);
        if (cs.textAlign === 'center') out.textos.push(`texto centrado: "${el.textContent.trim().slice(0, 40)}"`);
        const padre = el.parentElement;
        const pcs = getComputedStyle(padre);
        const util = padre.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight);
        const w = el.getBoundingClientRect().width;
        if (w < util - 1) out.textos.push(`ocupa ${Math.round(w)} de ${Math.round(util)} px: "${el.textContent.trim().slice(0, 40)}"`);
      }

      // Textos cortados o partidos a mitad de palabra en botones y títulos.
      for (const el of document.querySelectorAll('.btn__texto, .encabezado__titulo, .nav__texto, .grupo-conectado__cara > span')) {
        if (!visible(el)) continue;
        if (el.scrollWidth > el.clientWidth + 1) out.textos.push(`texto cortado: "${el.textContent.trim().slice(0, 40)}"`);
        const palabras = el.textContent.trim().split(/\s+/);
        const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
        if (palabras.length === 1 && el.getBoundingClientRect().height > lh * 1.5) out.textos.push(`palabra partida en dos líneas: "${palabras[0]}"`);
      }

      // Áreas táctiles de 48 x 48 (se mide el área del control más su zona ampliada).
      for (const el of document.querySelectorAll('a.btn, button, .nav__destino, .item-lista, .grupo-conectado__cara, .tarjeta-prenda__enlace')) {
        if (!visible(el)) continue;
        const b = el.getBoundingClientRect();
        const extra = el.matches('.btn--s') ? 8 : el.matches('.chip') ? 16 : 0;
        if (b.height + extra < 47.5 || b.width < 47.5) out.tactiles.push(`${Math.round(b.width)}x${Math.round(b.height)}: "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}"`);
      }
      return out;
    });
    if (r.scroll) falla(ctx, 'scroll horizontal: ' + r.scroll);
    r.acciones.forEach((m) => falla(ctx, 'acciones: ' + m));
    r.textos.forEach((m) => falla(ctx, 'texto: ' + m));
    r.tactiles.forEach((m) => falla(ctx, 'área táctil chica: ' + m));

    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    for (const v of axe.violations) {
      const msg = `axe ${v.impact}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target?.join(' ')}`;
      if (v.impact === 'serious' || v.impact === 'critical') falla(ctx, msg);
      else avisos.push(`[${ctx}] ${msg}`);
    }
  }
  return chequeosDePagina;
}
