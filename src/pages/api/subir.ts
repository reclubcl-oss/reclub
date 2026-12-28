import type { APIRoute } from 'astro';
import { checkAuth } from '../../lib/auth';
import { ErrorArchivo, esImagen, guardarArchivo } from '../../lib/almacen';

// Fotos, miniaturas y logos del portafolio
export const POST: APIRoute = async ({ request }) => {
  if (!checkAuth(request)) return Response.json({ error: 'Tu sesión terminó. Vuelve a entrar.' }, { status: 401 });
  try {
    const file = (await request.formData()).get('file');
    if (!(file instanceof File) || !esImagen(file.name)) return Response.json({ error: 'Usa una imagen JPG, PNG, WebP, GIF o SVG.' }, { status: 400 });
    return Response.json({ url: await guardarArchivo('fotos', file) });
  } catch (e) {
    if (e instanceof ErrorArchivo) return Response.json({ error: e.message }, { status: 400 });
    console.error('subir', e);
    return Response.json({ error: 'No se pudo subir la imagen. Inténtalo de nuevo.' }, { status: 500 });
  }
};
