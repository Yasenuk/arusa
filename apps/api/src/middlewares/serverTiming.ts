import type { RequestHandler, Response } from 'express';

export const serverTiming: RequestHandler = (req, res, next) => {
  const start = performance.now();
  res.locals.timings = [] as string[];

  const json = res.json.bind(res);
  res.json = (body) => {
    const total = (performance.now() - start).toFixed(1);
    res.setHeader('Server-Timing', [...res.locals.timings, `total;dur=${total}`].join(', '));
    return json(body);
  };

  next();
};

export async function timed<T>(res: Response, name: string, fn: () => Promise<T>): Promise<T> {
  const t = performance.now();
  try {
    return await fn();
  } finally {
    res.locals.timings.push(`${name};dur=${(performance.now() - t).toFixed(1)}`);
  }
}