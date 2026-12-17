import { forwardNicer } from '@/features/chatbot/nicer-proxy';

async function handle(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return forwardNicer(request, path);
}

export { handle as GET, handle as POST };
