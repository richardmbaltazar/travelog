<<<<<<< HEAD
import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI || !MONGODB_URI.startsWith("mongodb")) {
  throw new Error('Invalid MONGODB_URI environment variable inside .env.local');
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI).then((mongoose) => mongoose);
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
=======
// import mongoose package
import mongoose from 'mongoose';

// get connection string from environment
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
    throw new Error('Invalid MONGODB_URI environment variable inside .env.local');
}

// global caching so no extra multiple connections in dev
let cached = global.mongoose;

if (!cached) {
    cached = global.mongoose = {conn: null, promise: null};
}

export async function connectDB() {
    if (cached.conn) {
        return cached.conn;
    }
}

if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
    }).then((mongoose) => {
        return mongoose;
    });

    cached.conn = await cached.promisel
    return cached.conn;
}
>>>>>>> 027da6e (added details to destination, trip, and user)
