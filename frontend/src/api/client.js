const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/+$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorMessage =
      payload?.error?.message || `請求失敗（HTTP ${response.status}）`;
    throw new Error(errorMessage);
  }

  return payload?.data;
}

// 1. 取得所有住民列表
export function fetchPatients() {
  return request('/api/patients');
}

// 2. 取得指定住民的所有醫囑（依 created_at DESC 排序）
export function fetchPatientOrders(patientId) {
  return request(`/api/patients/${patientId}/orders`);
}

// 3. 為指定住民新增一筆醫囑
export function createPatientOrder(patientId, message) {
  return request(`/api/patients/${patientId}/orders`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

// 4. 編輯指定醫囑內容
export function updateOrder(orderId, message) {
  return request(`/api/orders/${orderId}`, {
    method: 'PUT',
    body: JSON.stringify({ message }),
  });
}
