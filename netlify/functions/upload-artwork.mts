import { createHash } from 'node:crypto';

export default async function uploadArtwork(
  request: Request,
): Promise<Response> {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Endast POST tillåts.' }, { status: 405 });
  }

  const jwt = process.env.PINATA_JWT;
  if (!jwt) {
    return Response.json(
      { error: 'Pinata är inte konfigurerat.' },
      { status: 500 },
    );
  }

  try {
    const payload = (await request.json()) as {
      dataUrl?: unknown;
      fileHash?: unknown;
    };

    const match =
      typeof payload.dataUrl === 'string'
        ? /^data:(image\/jpeg|image\/png|image\/webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(
            payload.dataUrl,
          )
        : null;

    if (!match || typeof payload.fileHash !== 'string') {
      return Response.json({ error: 'Ogiltig bilddata.' }, { status: 400 });
    }

    const mime = match[1];
    const bytes = Uint8Array.from(Buffer.from(match[2], 'base64'));

    if (bytes.length === 0 || bytes.length > 4 * 1024 * 1024) {
      return Response.json(
        { error: 'Välj en bild på högst 4 MiB.' },
        { status: 400 },
      );
    }

    const serverHash = `0x${createHash('sha256').update(bytes).digest('hex')}`;
    if (serverHash !== payload.fileHash.toLowerCase()) {
      return Response.json(
        { error: 'Filens hash matchar inte. Uppladdningen avbröts.' },
        { status: 400 },
      );
    }

    const extension =
      mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp';
    const file = new File([bytes], `artwork.${extension}`, { type: mime });

    const pinataForm = new FormData();
    pinataForm.append('network', 'public');
    pinataForm.append('file', file);

    const response = await fetch('https://uploads.pinata.cloud/v3/files', {
      method: 'POST',
      headers: { Authorization: `Bearer ${jwt}` },
      body: pinataForm,
    });

    if (!response.ok) {
      return Response.json(
        { error: 'Uppladdningen till Pinata misslyckades.' },
        { status: 502 },
      );
    }

    const result = (await response.json()) as { data?: { cid?: string } };
    const cid = result.data?.cid;
    if (!cid) {
      return Response.json(
        { error: 'Pinata returnerade inget CID.' },
        { status: 502 },
      );
    }

    return Response.json({ cid });
  } catch (cause) {
    console.error(
      'Upload error:',
      cause instanceof Error ? cause.message : 'okänt fel',
    );
    return Response.json(
      { error: 'Kunde inte behandla bilden.' },
      { status: 500 },
    );
  }
}
