import 'server-only'
import { NextResponse } from 'next/server'
import { env } from './env'

/** The extension's API routes answer only the published (and development) extension origins. */
export const corsHeaders = (req: Request): Record<string, string> => {
  const origin = req.headers.get('origin') ?? ''
  if (!env.extensionOrigins.includes(origin)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, authorization',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  }
}

export const preflight = (req: Request) => new NextResponse(null, { status: 204, headers: corsHeaders(req) })

export const json = (req: Request, body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { ...corsHeaders(req), 'Cache-Control': 'no-store' } })
