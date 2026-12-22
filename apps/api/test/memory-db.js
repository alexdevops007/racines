/**
 * Explicit test double for authorization/HTTP tests in environments where
 * a mongod process cannot start. This is NOT a MongoDB engine and does not
 * validate MongoDB persistence, transactions, indexes, TTL or deployment.
 * Run the same suite with RACINES_TEST_DB=mongo for real MongoDB coverage.
 */
import { randomUUID } from 'node:crypto';
const clone = value => structuredClone(value);
const equal = (a, b) => a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b;
const duplicate = () => Object.assign(new Error('Duplicate key (test double)'), { code: 11000 });

function matches(record, query) {
  return Object.entries(query).every(([key, expected]) => {
    if (key === '$or') return expected.some(item => matches(record, item));
    if (key === '$and') return expected.every(item => matches(record, item));
    const actual = record[key];
    if (expected && typeof expected === 'object' && !Array.isArray(expected) && !(expected instanceof Date)) {
      return Object.entries(expected).every(([operator, value]) => {
        if (operator === '$ne') return !equal(actual, value);
        if (operator === '$in') return value.some(item => item == null ? actual == null : equal(actual, item));
        if (operator === '$gt') return actual > value;
        if (operator === '$gte') return actual >= value;
        if (operator === '$lt') return actual < value;
        if (operator === '$lte') return actual <= value;
        throw new Error(`Unsupported test-double query operator: ${operator}`);
      });
    }
    if (expected == null) return actual == null;
    return Array.isArray(actual) ? actual.includes(expected) : equal(actual, expected);
  });
}

class Collection {
  constructor(name) { this.name = name; this.rows = []; this.unique = [{ fields: ['_id'], sparse: false }]; }
  async createIndex(fields, options = {}) { if (options.unique) this.unique.push({ fields: Object.keys(fields), sparse: options.sparse === true }); return Object.keys(fields).join('_'); }
  checkUnique(candidate, ignoreId) {
    for (const { fields, sparse } of this.unique) {
      if (sparse && fields.some(field => candidate[field] == null)) continue;
      if (this.rows.some(row => row._id !== ignoreId && fields.every(field => equal(row[field], candidate[field])))) throw duplicate();
    }
  }
  async insertOne(document) {
    document._id ||= randomUUID();
    this.checkUnique(document);
    this.rows.push(clone(document));
    return { acknowledged: true, insertedId: document._id };
  }
  async insertMany(documents) { for (const document of documents) await this.insertOne(document); return { acknowledged: true, insertedCount: documents.length }; }
  async findOne(query = {}, options = {}) { return clone(this.rows.find(row => matches(row, query)) || null); }
  find(query = {}, options = {}) {
    let rows = this.rows.filter(row => matches(row, query));
    const cursor = {
      sort(fields) { rows.sort((a, b) => { for (const [field, direction] of Object.entries(fields)) { if (a[field] > b[field]) return direction; if (a[field] < b[field]) return -direction; } return 0; }); return cursor; },
      limit(limit) { rows = rows.slice(0, limit); return cursor; },
      async toArray() { return clone(rows); },
    };
    return cursor;
  }
  async countDocuments(query = {}) { return this.rows.filter(row => matches(row, query)).length; }
  applyUpdate(record, update, inserted) {
    const next = clone(record);
    if (inserted && update.$setOnInsert) Object.assign(next, clone(update.$setOnInsert));
    if (update.$set) Object.assign(next, clone(update.$set));
    for (const key of Object.keys(update.$unset || {})) delete next[key];
    return next;
  }
  async updateOne(query, update, options = {}) {
    const index = this.rows.findIndex(row => matches(row, query));
    if (index >= 0) {
      const next = this.applyUpdate(this.rows[index], update, false);
      this.checkUnique(next, next._id); this.rows[index] = next;
      return { matchedCount: 1, modifiedCount: 1 };
    }
    if (options.upsert) {
      const fields = Object.fromEntries(Object.entries(query).filter(([key, value]) => !key.startsWith('$') && (value == null || typeof value !== 'object' || value instanceof Date)));
      const inserted = this.applyUpdate(fields, update, true);
      await this.insertOne(inserted);
      return { matchedCount: 0, modifiedCount: 0, upsertedId: inserted._id };
    }
    return { matchedCount: 0, modifiedCount: 0 };
  }
  async updateMany(query, update) {
    const ids = this.rows.filter(row => matches(row, query)).map(row => row._id);
    for (const _id of ids) await this.updateOne({ _id }, update);
    return { matchedCount: ids.length, modifiedCount: ids.length };
  }
  async findOneAndUpdate(query, update, options = {}) {
    const previous = await this.findOne(query);
    const result = await this.updateOne(query, update, options);
    if (options.returnDocument === 'after') return previous ? this.findOne({ _id: previous._id }) : result.upsertedId ? this.findOne({ _id: result.upsertedId }) : null;
    return previous;
  }
  async deleteMany(query = {}) {
    const count = this.rows.length;
    this.rows = this.rows.filter(row => !matches(row, query));
    return { deletedCount: count - this.rows.length };
  }
  async deleteOne(query = {}) {
    const index = this.rows.findIndex(row => matches(row, query));
    if (index === -1) return { deletedCount: 0 };
    this.rows.splice(index, 1); return { deletedCount: 1 };
  }
}

export function createMemoryDatabase() {
  const collections = new Map();
  return {
    collection(name) { if (!collections.has(name)) collections.set(name, new Collection(name)); return collections.get(name); },
    async collections() { return [...collections.values()]; },
    async command(command) { if (command.ping === 1) return { ok: 1 }; throw new Error('Unsupported test-double DB command'); },
    async dropDatabase() { collections.clear(); },
  };
}
