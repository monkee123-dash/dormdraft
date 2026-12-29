// Downloads a shop page for the link reader. People can send any address here,
// so it only follows links to public websites and stops at a sensible size.

import { lookup, type LookupAddress } from 'node:dns'
import { request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'
import { BlockList, isIP, type LookupFunction } from 'node:net'
import type { Transform } from 'node:stream'
import { createBrotliDecompress, createGunzip, createInflate } from 'node:zlib'

const TIMEOUT = 8000
const MOST_BYTES = 6_000_000
const MOST_REDIRECTS = 5

export type FetchFailure = 'bad-link' | 'blocked' | 'missing' | 'unreachable'

export class FetchError extends Error {
  readonly reason: FetchFailure
  constructor(reason: FetchFailure) {
    super(reason)
    this.reason = reason
  }
}

// Addresses that lead inside a network instead of to a public website.
const privateAddresses = new BlockList()
for (const [address, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) {
  privateAddresses.addSubnet(address, bits, 'ipv4')
}
// The only IPv6 addresses in public use start with 2 or 3. Of those, 2002:: and
// 64:ff9b:: style addresses can carry a private IPv4 address inside them.
const publicIPv6 = new BlockList()
publicIPv6.addSubnet('2000::', 3, 'ipv6')
const wrappedIPv4 = new BlockList()
wrappedIPv4.addSubnet('2002::', 16, 'ipv6')
wrappedIPv4.addSubnet('2001::', 32, 'ipv6')

export function isPublicAddress(address: string) {
  const version = isIP(address)
  if (version === 4) return !privateAddresses.check(address, 'ipv4')
  if (version === 6) {
    return publicIPv6.check(address, 'ipv6') && !wrappedIPv4.check(address, 'ipv6')
  }
  return false
}

/**
 * Finds a website's address and refuses private ones. It is used by the connection
 * itself, so the address that was checked is always the one connected to.
 */
const publicLookup: LookupFunction = (host, options, done) => {
  lookup(host, { ...options, all: true }, (error, addresses: LookupAddress[]) => {
    if (error) return done(error, '', 4)
    if (addresses.length === 0 || !addresses.every(({ address }) => isPublicAddress(address))) {
      return done(new FetchError('bad-link'), '', 4)
    }
    if (options.all) return done(null, addresses)
    done(null, addresses[0].address, addresses[0].family)
  })
}

/** The link as a URL if it is one the app is willing to open. */
export function parseLink(text: string) {
  if (!URL.canParse(text)) throw new FetchError('bad-link')
  const url = new URL(text)
  const isWeb = url.protocol === 'https:' || url.protocol === 'http:'
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const isAllowed =
    isWeb && !url.port && !url.username && !url.password &&
    (isIP(host) ? isPublicAddress(host) : host.includes('.'))
  if (!isAllowed) throw new FetchError('bad-link')
  return url
}

const UNPACKERS: Record<string, (() => Transform) | undefined> = {
  gzip: createGunzip,
  deflate: createInflate,
  br: createBrotliDecompress,
}

type Reply = { status: number; location?: string; body: string }

function download(url: URL, signal: AbortSignal): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const send = url.protocol === 'https:' ? httpsRequest : httpRequest
    const request = send(
      url,
      {
        signal,
        lookup: publicLookup,
        headers: {
          // Says plainly what is asking, so a shop can turn it away if it wants to.
          'user-agent': 'DormDraft/1.0 (room planner; reads one product page per link)',
          accept: 'text/html,application/xhtml+xml',
          'accept-language': 'en',
          'accept-encoding': 'gzip, deflate, br',
        },
      },
      (response) => {
        const status = response.statusCode ?? 0
        const { location } = response.headers
        if (status >= 300 && status < 400 && location) {
          response.destroy()
          return resolve({ status, location, body: '' })
        }
        const unpack = UNPACKERS[response.headers['content-encoding'] ?? '']?.()
        const stream = unpack ? response.pipe(unpack) : response
        const chunks: Buffer[] = []
        let bytes = 0
        const finish = () => resolve({ status, body: Buffer.concat(chunks).toString('utf8') })
        stream.on('data', (chunk: Buffer) => {
          chunks.push(chunk)
          bytes += chunk.length
          if (bytes > MOST_BYTES) {
            // Product details come early, so a huge page can be cut short.
            finish()
            response.destroy()
          }
        })
        stream.on('end', finish)
        stream.on('error', reject)
        response.on('error', reject)
      },
    )
    request.on('error', reject)
    request.end()
  })
}

// Pages shops show instead of the product when they think a robot is asking.
const CHALLENGE =
  /<title[^>]*>\s*(access denied|robot or human|just a moment|are you a robot|pardon our interruption|attention required)|captcha-delivery|validateCaptcha|px-captcha|opfcaptcha|click the button below to continue shopping/i

/** The page's HTML and its address after any redirects. */
export async function fetchPage(link: string) {
  let url = parseLink(link)
  const signal = AbortSignal.timeout(TIMEOUT)
  for (let hop = 0; hop <= MOST_REDIRECTS; hop++) {
    let reply: Reply
    try {
      reply = await download(url, signal)
    } catch (error) {
      throw error instanceof FetchError ? error : new FetchError('unreachable')
    }
    if (reply.location) {
      if (!URL.canParse(reply.location, url)) throw new FetchError('unreachable')
      url = parseLink(new URL(reply.location, url).href)
      continue
    }
    if (reply.status === 404 || reply.status === 410) throw new FetchError('missing')
    if ([401, 403, 429, 503].includes(reply.status)) throw new FetchError('blocked')
    if (reply.status !== 200) throw new FetchError('unreachable')
    // Real product pages can mention captchas too, but they are far longer.
    if (reply.body.length < 60_000 && CHALLENGE.test(reply.body)) throw new FetchError('blocked')
    return { html: reply.body, url: url.href }
  }
  throw new FetchError('unreachable')
}
