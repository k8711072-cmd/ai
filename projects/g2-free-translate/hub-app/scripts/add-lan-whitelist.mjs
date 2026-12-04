#!/usr/bin/env node
/**
 * Patch app.json network whitelist with a LAN WebSocket URL.
 * Usage: node scripts/add-lan-whitelist.mjs ws://192.168.1.23:8765
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const url = process.argv[2]
if (!url || !/^wss?:\/\//.test(url)) {
  console.error('Usage: node scripts/add-lan-whitelist.mjs ws://<LAN-IP>:8765')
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
const httpUrl = url.replace(/^ws/, 'http')
const set = new Set(network.whitelist || [])
set.add(url)
set.add(httpUrl)
network.whitelist = [...set]
fs.writeFileSync(appJsonPath, JSON.stringify(app, null, 2) + '\n')
console.log('Updated whitelist:', network.whitelist)
