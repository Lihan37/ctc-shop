import { db } from '../lib/db';
import { enquirySchema, normalizePhone } from '../../../src/lib/validation';
import { checkOrigin, clientKey, rateLimit } from '../lib/auth';
import { errorResponse } from '../lib/http';
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    await rateLimit('enquiry:' + (await clientKey(req)), 5, 3600);
    const { website: _, ...data } = enquirySchema.parse(await req.json());
    await db.enquiry.create({ data: { ...data, phone: normalizePhone(data.phone)! } });
    return Response.json(
      {
        ok: true,
        message: 'Your enquiry has been received. Our team can now review your requirements.',
      },
      { status: 201 },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
