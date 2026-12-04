// Tiny data-access layer with two interchangeable back ends:
//   * MongoStore - used when MONGO_URI is set (MongoDB / Atlas)
//   * FileStore  - JSON file (data/db.json), zero setup, good for the lab PC
// Every document has a string "id" field, so routes never care which store is active.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const COLLECTIONS = ['users', 'notes', 'messages'];

const matches = (doc, filter) => Object.entries(filter).every(([k, v]) => doc[k] === v);

class FileStore {
  constructor(file) {
    this.file = file;
    this.name = `JSON file (${path.relative(process.cwd(), file) || file})`;
    this.data = Object.fromEntries(COLLECTIONS.map((c) => [c, []]));
  }
  async connect() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    if (fs.existsSync(this.file)) {
      try {
        this.data = { ...this.data, ...JSON.parse(fs.readFileSync(this.file, 'utf8')) };
      } catch {
        console.warn('db.json was unreadable - starting with an empty database');
      }
    }
  }
  _save() {
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }
  async insert(coll, doc) {
    const record = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...doc };
    this.data[coll].push(record);
    this._save();
    return { ...record };
  }
  async findOne(coll, filter) {
    const d = this.data[coll].find((x) => matches(x, filter));
    return d ? { ...d } : null;
  }
  async find(coll, filter = {}, { sort = 'createdAt', limit = 0, desc = false } = {}) {
    let out = this.data[coll].filter((x) => matches(x, filter)).map((x) => ({ ...x }));
    out.sort((a, b) => (a[sort] > b[sort] ? 1 : a[sort] < b[sort] ? -1 : 0));
    if (desc) out.reverse();
    return limit ? out.slice(0, limit) : out;
  }
  async update(coll, filter, patch) {
    const d = this.data[coll].find((x) => matches(x, filter));
    if (!d) return null;
    Object.assign(d, patch, { updatedAt: new Date().toISOString() });
    this._save();
    return { ...d };
  }
  async remove(coll, filter) {
    const i = this.data[coll].findIndex((x) => matches(x, filter));
    if (i === -1) return false;
    this.data[coll].splice(i, 1);
    this._save();
    return true;
  }
}

class MongoStore {
  constructor(uri, dbName) {
    this.uri = uri;
    this.dbName = dbName;
    this.name = `MongoDB (${dbName})`;
  }
  async connect() {
    const { MongoClient } = require('mongodb'); // loaded lazily: only needed when MONGO_URI is set
    this.client = new MongoClient(this.uri);
    await this.client.connect();
    this.db = this.client.db(this.dbName);
    await this.db.collection('users').createIndex({ email: 1 }, { unique: true });
    await this.db.collection('users').createIndex({ username: 1 }, { unique: true });
    await this.db.collection('notes').createIndex({ ownerId: 1 });
  }
  _c(coll) {
    return this.db.collection(coll);
  }
  async insert(coll, doc) {
    const record = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...doc };
    await this._c(coll).insertOne({ ...record });
    return record;
  }
  async findOne(coll, filter) {
    return this._c(coll).findOne(filter, { projection: { _id: 0 } });
  }
  async find(coll, filter = {}, { sort = 'createdAt', limit = 0, desc = false } = {}) {
    let cur = this._c(coll).find(filter, { projection: { _id: 0 } }).sort({ [sort]: desc ? -1 : 1 });
    if (limit) cur = cur.limit(limit);
    return cur.toArray();
  }
  async update(coll, filter, patch) {
    return this._c(coll).findOneAndUpdate(
      filter,
      { $set: { ...patch, updatedAt: new Date().toISOString() } },
      { returnDocument: 'after', projection: { _id: 0 } }
    );
  }
  async remove(coll, filter) {
    const r = await this._c(coll).deleteOne(filter);
    return r.deletedCount > 0;
  }
}

function createStore(cfg) {
  return cfg.mongoUri
    ? new MongoStore(cfg.mongoUri, cfg.mongoDbName)
    : new FileStore(path.join(__dirname, '..', '..', 'data', 'db.json'));
}

module.exports = { createStore, FileStore, MongoStore };
