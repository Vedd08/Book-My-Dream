import mongoose from 'mongoose'
import { seedOnce } from './seed'

// The connection is cached so warm serverless invocations reuse it.
let ready: Promise<void> | null = null

export function connectDb(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const uri = process.env.MONGODB_URI
      if (!uri) throw new Error('MONGODB_URI is not set')
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 })
      await seedOnce()
    })().catch(err => {
      ready = null // let the next request retry
      throw err
    })
  }
  return ready
}
