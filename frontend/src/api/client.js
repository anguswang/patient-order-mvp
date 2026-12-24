const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000'
).replace(/\/+$/, '');

const DEFAULT_TIMEOUT_MS = 10000;
const TIMEOUT_ERROR_MESSAGE = '連線逾時，請稍後再試並重新整理確認狀態';

async function request(path, options = {}) {
  const { headers: customHeaders, timeoutMs = DEFAULT_TIMEOUT_MS, ...restOptions } =
    options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const hasBody = restOptions.body !== undefined;
  const headers = {
    ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
    ...(customHeaders || {}),
  };

  try {
    let response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...restOptions,
        headers,
        signal: controller.signal,
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error(TIMEOUT_ERROR_MESSAGE);
      }
      throw new Error('無法連線至伺服器，請確認網路與後端服務狀態');
    }

    let payload;
    try {
      payload = await response.json();
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error(TIMEOUT_ERROR_MESSAGE);
      }
      if (!response.ok) {
        throw new Error(`請求失敗（HTTP ${response.status}）`);
      }
      throw new Error('伺服器回傳資料格式異常，請重新整理畫面確認最新狀態');
    }

    if (!response.ok) {
      const errorMessage =
        payload?.error?.message || `請求失敗（HTTP ${response.status}）`;
      throw new Error(errorMessage);
    }

    return payload?.data;
  } finally {
    clearTimeout(timeoutId);
  }
}

function assertArray(data) {
  if (!Array.isArray(data)) {
    throw new Error('伺服器回傳清單格式異常，請重新整理畫面確認最新狀態');
  }
  return data;
}

function assertOrderObject(data) {
  if (!data || typeof data !== 'object' || typeof data.id !== 'number') {
    throw new Error('伺服器回傳醫囑格式異常，請重新整理畫面確認最新狀態');
  }
  return data;
}

// 1. 取得所有住民列表
export async function fetchPatients() {
  const data = await request('/api/patients');
  return assertArray(data);
}

// 2. 取得指定住民的所有醫囑（依 created_at DESC 排序）
export async function fetchPatientOrders(patientId) {
  const data = await request(`/api/patients/${patientId}/orders`);
  return assertArray(data);
}

// 3. 為指定住民新增一筆醫囑
export async function createPatientOrder(patientId, message) {
  const data = await request(`/api/patients/${patientId}/orders`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
  return assertOrderObject(data);
}

// 4. 編輯指定醫囑內容
export async function updateOrder(orderId, message) {
  const data = await request(`/api/orders/${orderId}`, {
    method: 'PUT',
    body: JSON.stringify({ message }),
  });
  return assertOrderObject(data);
}
