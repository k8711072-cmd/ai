#!/usr/bin/env node
/**
 * Patch app.json network whitelist with a Beeper Server origin.
 * Even Hub matches full origins (not prefixes). Localhost is the phone itself.
 *
 * Usage:
 *   node scripts/add-beeper-whitelist.mjs https://beeper.example.com
 *   node scripts/add-beeper-whitelist.mjs http://127.0.0.1:23373
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const raw = process.argv[2]
if (!raw || !/^https?:\/\//i.test(raw)) {
  console.error('Usage: node scripts/add-beeper-whitelist.mjs https://<beeper-host>')
  process.exit(1)
}

let origin
try {
  const u = new URL(raw)
  origin = u.origin
} catch {
  console.error('Invalid URL:', raw)
  process.exit(1)
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const appJsonPath = path.join(root, 'app.json')
const app = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'))
const network = app.permissions.find((p) => p.name === 'network')
if (!network) {
  console.error('network permission missing')
  process.exit(1)
}

const set = new Set(network.whitelist || [])
set.add(origin)
network.whitelist = [...set]
fs.writeFileSync(appJsonPath, JSON.stringify(app, null, 2) + '\n')
console.log('Updated whitelist:', network.whitelist)
console.log('Remember: pack .ehpk after changing whitelist. QR preview may skip some checks.')
