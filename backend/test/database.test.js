const test = require('node:test');
const assert = require('node:assert/strict');
const { createDatabase } = require('../src/db/database');
const patientRepository = require('../src/db/patientRepository');
const orderRepository = require('../src/db/orderRepository');

test('database.query returns normalized plain JS array without leaking pg Result', async () => {
  const mockPool = {
    async query(sql, params) {
      assert.equal(sql, 'SELECT id, name FROM patients WHERE id = $1');
      assert.deepEqual(params, [1]);
      return {
        command: 'SELECT',
        rowCount: 1,
        rows: [{ id: 1, name: '小民' }],
      };
    },
  };

  const db = createDatabase(mockPool);
  const rows = await db.query('SELECT id, name FROM patients WHERE id = $1', [1]);

  assert.ok(Array.isArray(rows));
  assert.deepEqual(rows, [{ id: 1, name: '小民' }]);
});

test('database.transaction executes BEGIN -> callback -> COMMIT and releases client', async () => {
  const executed = [];
  let released = false;

  const mockClient = {
    async query(sql, params) {
      executed.push({ sql, params });
      if (sql.startsWith('INSERT')) {
        return { rows: [{ id: 10, message: params[0] }] };
      }
      return { rows: [] };
    },
    release() {
      released = true;
    },
  };

  const mockPool = {
    async connect() {
      return mockClient;
    },
  };

  const db = createDatabase(mockPool);
  const result = await db.transaction(async (tx) => {
    const rows = await tx.query('INSERT INTO orders (message) VALUES ($1)', ['測試交易']);
    return rows[0];
  });

  assert.deepEqual(result, { id: 10, message: '測試交易' });
  assert.deepEqual(
    executed.map((item) => item.sql),
    ['BEGIN', 'INSERT INTO orders (message) VALUES ($1)', 'COMMIT']
  );
  assert.equal(released, true);
});

test('database.transaction rolls back, rethrows error, and still releases client on failure', async () => {
  const executed = [];
  let released = false;

  const mockClient = {
    async query(sql) {
      executed.push(sql);
      return { rows: [] };
    },
    release() {
      released = true;
    },
  };

  const mockPool = {
    async connect() {
      return mockClient;
    },
  };

  const db = createDatabase(mockPool);

  await assert.rejects(
    () =>
      db.transaction(async (tx) => {
        await tx.query('UPDATE orders SET message = $1', ['boom']);
        throw new Error('模擬交易失敗');
      }),
    /模擬交易失敗/
  );

  assert.deepEqual(executed, [
    'BEGIN',
    'UPDATE orders SET message = $1',
    'ROLLBACK',
  ]);
  assert.equal(released, true);
});

test('database.transaction preserves original error and destroys client when ROLLBACK fails', async () => {
  let released = false;
  let destroyFlag = null;

  const mockClient = {
    async query(sql) {
      if (sql === 'ROLLBACK') {
        throw new Error('連線中斷導致 ROLLBACK 失敗');
      }
      return { rows: [] };
    },
    release(destroy) {
      released = true;
      destroyFlag = destroy;
    },
  };

  const db = createDatabase({
    async connect() {
      return mockClient;
    },
  });

  await assert.rejects(
    () =>
      db.transaction(async () => {
        throw new Error('原始業務錯誤');
      }),
    /原始業務錯誤/
  );

  assert.equal(released, true);
  assert.equal(destroyFlag, true);
});

test('repositories execute within database.transaction when passed tx executor', async () => {
  const executed = [];
  let released = false;

  const mockClient = {
    async query(sql, params) {
      executed.push({ sql: sql.trim(), params });
      if (sql.includes('FROM patients')) {
        return { rows: [{ id: 1, name: '小民' }] };
      }
      if (sql.includes('INSERT INTO orders')) {
        return { rows: [{ id: 99, patient_id: 1, message: params[1] }] };
      }
      return { rows: [] };
    },
    release() {
      released = true;
    },
  };

  const db = createDatabase({
    async connect() {
      return mockClient;
    },
  });

  const created = await db.transaction(async (tx) => {
    const patient = await patientRepository.findPatientById(1, tx);
    assert.deepEqual(patient, { id: 1, name: '小民' });
    return orderRepository.createOrder(patient.id, '交易內新增醫囑', tx);
  });

  assert.deepEqual(created, { id: 99, patient_id: 1, message: '交易內新增醫囑' });
  assert.equal(executed[0].sql, 'BEGIN');
  assert.equal(executed[executed.length - 1].sql, 'COMMIT');
  assert.equal(released, true);
});

test('database.close delegates to pool.end()', async () => {
  let ended = false;
  const mockPool = {
    async end() {
      ended = true;
    },
  };

  const db = createDatabase(mockPool);
  await db.close();

  assert.equal(ended, true);
});
