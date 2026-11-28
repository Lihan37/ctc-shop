import { ZodError } from 'zod';
import { HttpError } from './auth';
export function errorResponse(e: unknown) {
  if (e instanceof ZodError)
    return Response.json(
      { error: e.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') },
      { status: 400 },
    );
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  if (typeof e === 'object' && e && 'code' in e && e.code === 'P2002')
    return Response.json({ error: 'This slug or email is already in use.' }, { status: 409 });
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'request_failed',
      code: typeof e === 'object' && e && 'code' in e ? String(e.code) : 'INTERNAL',
    }),
  );
  return Response.json(
    { error: 'The request could not be completed. Please try again.' },
    { status: 500 },
  );
}
