import mongoose from 'mongoose'
import Package from './models/Package'
import Destination from './models/Destination'
import BlogPost from './models/BlogPost'
import GalleryImage from './models/GalleryImage'
import GallerySlide from './models/GallerySlide'

import packages from './data/packages.json'
import destinations from './data/destinations.json'
import blogs from './data/blogs.json'
import gallery from './data/gallery.json'
import gallerySlides from './data/gallerySlides.json'

const SETS: [mongoose.Model<any>, object[]][] = [
  [Package, packages],
  [Destination, destinations],
  [BlogPost, blogs],
  [GalleryImage, gallery],
  [GallerySlide, gallerySlides],
]

/**
 * Loads the starter content the first time an empty database is used.
 * A marker document makes sure it never runs again, so content deleted
 * in the admin panel stays deleted. It never deletes anything.
 */
export async function seedOnce() {
  const meta = mongoose.connection.collection<{ _id: string; at: Date }>('meta')
  try {
    await meta.insertOne({ _id: 'starter-content', at: new Date() })
  } catch (err: any) {
    if (err?.code === 11000) return
    throw err
  }
  try {
    for (const [model, docs] of SETS) {
      if ((await model.estimatedDocumentCount()) === 0) await model.insertMany(docs)
    }
    console.log('Starter content loaded')
  } catch (err) {
    await meta.deleteOne({ _id: 'starter-content' })
    throw err
  }
}
