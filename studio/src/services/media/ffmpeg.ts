/**
 * ffprobe and ffmpeg for the Library: a video's length and size, and a poster frame. Runs the
 * installed binaries without a shell; a missing or failing binary gives empty facts, never an error.
 */
import 'server-only';
import {execFile} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, rename} from 'node:fs/promises';
import path from 'node:path';
import {promisify} from 'node:util';

const run = promisify(execFile);

export type Probe = {duration: number | null; width: number | null; height: number | null};

/** Seconds and pixels of a video (display size, so rotated phone clips read as portrait). */
export async function probeVideo(file: string): Promise<Probe> {
  try {
    const {stdout} = await run(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=width,height:stream_side_data=rotation:format=duration',
        '-of',
        'json',
        file,
      ],
      {timeout: 15_000},
    );
    const data = JSON.parse(stdout) as {
      streams?: {width?: number; height?: number; side_data_list?: {rotation?: number}[]}[];
      format?: {duration?: string};
    };
    const stream = data.streams?.[0];
    const rotated = Math.abs(stream?.side_data_list?.[0]?.rotation ?? 0) === 90;
    const duration = Number(data.format?.duration);
    return {
      duration: Number.isFinite(duration) ? Math.round(duration) : null,
      width: (rotated ? stream?.height : stream?.width) ?? null,
      height: (rotated ? stream?.width : stream?.height) ?? null,
    };
  } catch {
    return {duration: null, width: null, height: null};
  }
}

/** A 360-px-tall JPEG poster of the video one second in, made once into `target`. */
export async function posterFrame(file: string, target: string) {
  if (existsSync(target)) return target;
  await mkdir(path.dirname(target), {recursive: true});
  const temporary = `${target}.${process.pid}.tmp.jpg`;
  await run(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-ss',
      '1',
      '-i',
      file,
      '-frames:v',
      '1',
      '-vf',
      'scale=-2:360',
      '-q:v',
      '4',
      temporary,
    ],
    {timeout: 20_000},
  );
  await rename(temporary, target);
  return target;
}
