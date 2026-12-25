import mongoose from 'mongoose'
import { seedOnce } from './seed'

// The connection is cached so every request reuses it.
let ready: Promise<void> | null = null

export function connectDb(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const uri = process.env.MONGODB_URI
      if (!uri) throw new Error('MONGODB_URI is not set')
      // The user name and password can be kept out of the address, in their own variables.
      const user = process.env.MONGODB_USER?.trim()
      const pass = process.env.MONGODB_PASSWORD?.trim()
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 5,
        ...(user && pass ? { user, pass } : {}),
      })
      await seedOnce()
    })().catch(err => {
      ready = null // let the next request retry
      throw err
    })
  }
  return ready
}
