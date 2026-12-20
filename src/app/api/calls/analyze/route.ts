import { NextRequest } from "next/server";
import {
  isAcceptedAudio,
  MAX_FILE_BYTES,
  MAX_FILES,
} from "@/lib/calls/audio";
import { isSarvamConfigured, MISSING_KEY_MESSAGE } from "@/lib/calls/config";
import { publicErrorMessage } from "@/lib/calls/errors";
import { processCallFiles, readUploadedFiles } from "@/lib/calls/pipeline";
import type { CallEvent } from "@/lib/calls/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;

export async function POST(req: NextRequest) {
  if (!isSarvamConfigured()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "Could not read the uploaded files." }, { status: 400 });
  }

  let files: { name: string; type: string; bytes: Buffer }[];
  try {
    files = await readUploadedFiles(form);
  } catch (error) {
    return Response.json({ error: publicErrorMessage(error) }, { status: 400 });
  }

  if (!files.length) {
    return Response.json({ error: "Choose at least one audio file." }, { status: 400 });
  }
  if (files.length > MAX_FILES) {
    return Response.json(
      { error: `Upload at most ${MAX_FILES} files at a time.` },
      { status: 400 }
    );
  }

  for (const file of files) {
    if (!file.bytes.length) {
      return Response.json({ error: `${file.name} is empty.` }, { status: 400 });
    }
    if (file.bytes.length > MAX_FILE_BYTES) {
      return Response.json(
        { error: `${file.name} is larger than 200 MB.` },
        { status: 400 }
      );
    }
    if (!isAcceptedAudio(file.name, file.type)) {
      return Response.json(
        { error: `${file.name} is not a supported audio format.` },
        { status: 400 }
      );
    }
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: CallEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await processCallFiles(files, send);
      } catch (error) {
        send({
          type: "error",
          index: -1,
          fileName: "",
          message: publicErrorMessage(error),
        });
        send({ type: "done" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
