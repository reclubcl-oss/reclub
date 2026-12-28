import type { APIRoute } from 'astro';
import { checkAuth } from '../../../../lib/auth';
import { ErrorArchivo, guardarArchivo } from '../../../../lib/almacen';

export const POST: APIRoute = async ({ request }) => {
  if (!checkAuth(request)) return new Response('Unauthorized', { status: 401 });
  const form = await request.formData();
  const file = form.get('file') as File;
  const clientId = form.get('client_id') as string;
  if (!file || !clientId) return Response.json({ error: 'Faltan datos' }, { status: 400 });
  try {
    return Response.json({ url: await guardarArchivo('docs', file) });
  } catch (e) {
    if (e instanceof ErrorArchivo) return Response.json({ error: e.message }, { status: 400 });
    console.error('upload-doc', e);
    return Response.json({ error: 'No se pudo subir el documento. Inténtalo de nuevo.' }, { status: 500 });
  }
};
