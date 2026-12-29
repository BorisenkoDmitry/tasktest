import { readFileSync } from 'node:fs'
import { X509Certificate } from 'node:crypto'
import { join } from 'node:path'
import https from 'node:https'
import { rootCertificates } from 'node:tls'

const maxOrigin = 'https://platform-api2.max.ru'
const maxCaSha256 = 'D26D2D0231B7C39F92CC738512BA54103519E4405D68B5BD703E9788CA8ECF31'

// Only this private agent gets the extra root. Never register it as a global CA.
function createMaxAgent() {
  const pem = readFileSync(join(__dirname, 'certs', 'russian-trusted-root-ca.pem'), 'ascii')
  const root = new X509Certificate(pem)
  if (
    !root.ca ||
    root.fingerprint256.replaceAll(':', '') !== maxCaSha256 ||
    !root.verify(root.publicKey)
  ) {
    throw new Error('Invalid MAX trust anchor')
  }
  return new https.Agent({
    ca: [...rootCertificates, pem],
    rejectUnauthorized: true,
    keepAlive: true,
    maxSockets: 16,
  })
}

const maxAgent = createMaxAgent()

export async function requestMax(path: string, token: string, body?: object) {
  const url = new URL(path, maxOrigin)
  if (url.protocol !== 'https:' || url.origin !== maxOrigin || url.username || url.password)
    throw new Error('Unexpected MAX origin')

  // node:https never follows Location. Every non-2xx response, including 3xx, fails in MaxApi.
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = token
  const options = {
    agent: maxAgent,
    method: body ? 'POST' : 'GET',
    headers,
    signal: AbortSignal.timeout(16000),
    rejectUnauthorized: true,
    servername: url.hostname,
  }
  return new Promise<{ status: number; text: string }>((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      const status = res.statusCode ?? 0
      if (status < 200 || status >= 300) {
        res.resume()
        resolve({ status, text: '' })
        return
      }
      let text = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => {
        text += chunk
      })
      res.on('error', reject)
      res.on('end', () => resolve({ status, text }))
    })
    req.on('error', reject)
    req.end(body ? JSON.stringify(body) : undefined)
  })
}
