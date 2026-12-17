import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import mongoose from "mongoose";

/**
 * One cached connection pool per server instance. Vercel serves many requests from one instance, and
 * attachDatabasePool lets idle connections close before that instance is paused, which matters on a
 * free MongoDB cluster with 500 connections in all. autoIndex/autoCreate stay off because the
 * database is shared with the original CodeCitadel site: this app must never change the
 * indexes of live collections as a side effect. Run `npm run db:indexes` for new ones.
 */
mongoose.set("autoIndex", false);
mongoose.set("autoCreate", false);

const globalForDb = globalThis as unknown as { dbPromise?: Promise<typeof mongoose> };

export function connectDb() {
  if (!globalForDb.dbPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not set");
    globalForDb.dbPromise = mongoose
      .connect(uri, { maxPoolSize: 10, maxIdleTimeMS: 10000, serverSelectionTimeoutMS: 8000 })
      .then((db) => {
        attachDatabasePool(db.connection.getClient());
        return db;
      })
      .catch((err) => {
        globalForDb.dbPromise = undefined;
        throw err;
      });
  }
  return globalForDb.dbPromise;
}

// A new server starts connecting while the rest of the page's code is still loading, so its first visitor waits for less.
if (process.env.VERCEL && process.env.MONGODB_URI && process.env.NEXT_PHASE !== "phase-production-build") connectDb().catch(() => { /* asked again, and reported, by the page itself */ });
