// Archivos subidos (fotos, logos y documentos) guardados en la base Neon. Reemplaza a Vercel Blob.
import { randomBytes } from 'node:crypto';
import sql from './db';

// Vercel no acepta más de 4,5 MB por solicitud
export const MAX_ARCHIVO = 4_300_000;
const TOPE = 300 * 1024 * 1024; // la base gratuita admite 0,5 GB y también guarda los datos de Reclub

const TIPOS: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', pdf: 'application/pdf',
};
export const esImagen = (nombre: string) => (TIPOS[extension(nombre)] ?? '').startsWith('image/');
const extension = (nombre: string) => (/\.([a-z0-9]{1,5})$/i.exec(nombre)?.[1] ?? 'bin').toLowerCase();

let lista: Promise<unknown> | null = null;
const tabla = () => (lista ??= sql`
  CREATE TABLE IF NOT EXISTS archivos (
    nombre TEXT PRIMARY KEY, original TEXT NOT NULL, datos BYTEA NOT NULL, creado TIMESTAMPTZ NOT NULL DEFAULT now()
  )`.catch((e: unknown) => { lista = null; throw e; }));

export class ErrorArchivo extends Error {}

export async function guardarArchivo(carpeta: string, file: File): Promise<string> {
  if (!file.size) throw new ErrorArchivo('El archivo está vacío.');
  if (file.size > MAX_ARCHIVO) throw new ErrorArchivo('El archivo pesa más de 4 MB. Comprímelo e inténtalo de nuevo.');
  await tabla();
  const [{ n }] = await sql`SELECT COALESCE(SUM(octet_length(datos)), 0)::bigint AS n FROM archivos`;
  if (Number(n) + file.size > TOPE) throw new ErrorArchivo('No queda espacio para más archivos.');
  const nombre = `${carpeta}/${randomBytes(16).toString('hex')}.${extension(file.name)}`;
  const datos = Buffer.from(await file.arrayBuffer()).toString('base64');
  await sql`INSERT INTO archivos (nombre, original, datos) VALUES (${nombre}, ${file.name.slice(0, 200)}, decode(${datos}, 'base64'))`;
  return `/api/archivo?n=${nombre}`;
}

export async function leerArchivo(nombre: string) {
  await tabla();
  const [r] = await sql`SELECT original, encode(datos, 'base64') AS datos FROM archivos WHERE nombre = ${nombre}`;
  return r ? { original: r.original as string, tipo: TIPOS[extension(nombre)] ?? null, datos: Buffer.from(r.datos as string, 'base64') } : null;
}
