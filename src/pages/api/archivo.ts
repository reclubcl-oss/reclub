import type { APIRoute } from 'astro';
import { leerArchivo } from '../../lib/almacen';

export const GET: APIRoute = async ({ url }) => {
  const nombre = url.searchParams.get('n') ?? '';
  try {
    const a = /^[a-z0-9]+\/[0-9a-f]{32}\.[a-z0-9]{1,5}$/.test(nombre) ? await leerArchivo(nombre) : null;
    if (!a) return new Response('No encontrado', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    const privado = nombre.startsWith('docs/');
    return new Response(new Uint8Array(a.datos), {
      headers: {
        'Content-Type': a.tipo ?? 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        // Un SVG puede traer código: aquí nunca se ejecuta
        ...(a.tipo === 'image/svg+xml' ? { 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox" } : {}),
        'Content-Disposition': `${a.tipo ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(a.original)}`,
        'Cache-Control': privado ? 'private, no-store' : 'public, max-age=31536000, immutable',
        ...(privado ? { 'X-Robots-Tag': 'noindex' } : { 'Vercel-CDN-Cache-Control': 'max-age=31536000' }),
      },
    });
  } catch (e) {
    console.error('archivo', e);
    return new Response('Inténtalo de nuevo', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
};
