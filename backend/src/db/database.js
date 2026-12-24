const defaultPool = require('./pool');

/**
 * 封裝資料庫存取介面（query / transaction / close）
 * - 統一回傳純 JavaScript 陣列（rows），不將 pg 特有的 Result 物件洩漏至上層
 * - 集中管理交易（BEGIN / COMMIT / ROLLBACK）與連線釋放（finally client.release）
 */
function createDatabase(pool) {
  async function query(sql, params = []) {
    const result = await pool.query(sql, params);
    return Array.isArray(result?.rows) ? result.rows : [];
  }

  async function transaction(callback) {
    const client = await pool.connect();
    let destroy = false;
    const tx = {
      async query(sql, params = []) {
        const result = await client.query(sql, params);
        return Array.isArray(result?.rows) ? result.rows : [];
      },
    };

    try {
      await client.query('BEGIN');
      const output = await callback(tx);
      await client.query('COMMIT');
      return output;
    } catch (err) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackErr) {
        destroy = true;
        console.error('[DB Transaction] ROLLBACK failed:', {
          code: rollbackErr.code || null,
          message: rollbackErr.message,
        });
      }
      throw err;
    } finally {
      client.release(destroy);
    }
  }

  async function close() {
    await pool.end();
  }

  return {
    query,
    transaction,
    close,
  };
}

const database = createDatabase(defaultPool);

module.exports = {
  ...database,
  createDatabase,
};
