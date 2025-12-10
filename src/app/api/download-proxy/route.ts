import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get('imageUrl');
  const filename = searchParams.get('filename') || 'download';

  if (!imageUrl) {
    return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
  }

  try {
    const response = await fetch(imageUrl);

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to fetch image from external source for download: ${response.statusText}` },
        { status: response.status }
      );
    }

    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    const contentDisposition = `attachment; filename="${filename}.${contentType.split('/')[1] || 'bin'}"`;

    return new NextResponse(response.body, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': contentDisposition,
      },
      status: 200,
    });
  } catch (error) {
    console.error('Error proxying image for download:', error);
    return NextResponse.json({ error: 'Failed to proxy image for download' }, { status: 500 });
  }
}
