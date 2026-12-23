import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import {
  createPatientOrder,
  fetchPatientOrders,
  updateOrder,
} from '../api/client';

function formatDateTime(isoString) {
  if (!isoString) return '';
  return new Intl.DateTimeFormat('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoString));
}

function OrderDialog({ patient, open, onClose }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // 新增醫囑狀態
  const [isAdding, setIsAdding] = useState(false);
  const [newMessage, setNewMessage] = useState('');

  // 行內編輯醫囑狀態
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [editingMessage, setEditingMessage] = useState('');

  useEffect(() => {
    if (!open || !patient) {
      return;
    }

    let isCancelled = false;

    async function loadOrders() {
      setLoading(true);
      setError('');
      setIsAdding(false);
      setNewMessage('');
      setEditingOrderId(null);
      setEditingMessage('');

      try {
        const data = await fetchPatientOrders(patient.id);
        if (!isCancelled) {
          setOrders(data || []);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err.message || '讀取醫囑失敗');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => {
      isCancelled = true;
    };
  }, [open, patient]);

  async function handleCreateOrder(event) {
    event.preventDefault();
    const trimmed = newMessage.trim();
    if (!trimmed) {
      setError('請輸入醫囑內容，不可為空白');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const created = await createPatientOrder(patient.id, trimmed);
      setOrders((prev) => [created, ...prev]);
      setNewMessage('');
      setIsAdding(false);
    } catch (err) {
      setError(err.message || '新增醫囑失敗');
    } finally {
      setSubmitting(false);
    }
  }

  function handleStartEdit(order) {
    setError('');
    setEditingOrderId(order.id);
    setEditingMessage(order.message);
  }

  function handleCancelEdit() {
    setEditingOrderId(null);
    setEditingMessage('');
    setError('');
  }

  async function handleSaveEdit(orderId) {
    const trimmed = editingMessage.trim();
    if (!trimmed) {
      setError('醫囑內容不可為空白');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const updated = await updateOrder(orderId, trimmed);
      setOrders((prev) =>
        prev.map((item) => (item.id === orderId ? updated : item))
      );
      setEditingOrderId(null);
      setEditingMessage('');
    } catch (err) {
      setError(err.message || '更新醫囑失敗');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Typography variant="h6" component="span">
          {patient ? `${patient.name} 的醫囑列表` : '醫囑列表'}
        </Typography>
        <Button
          variant="contained"
          size="small"
          startIcon={<AddIcon />}
          disabled={loading || submitting}
          onClick={() => {
            setError('');
            setIsAdding((prev) => !prev);
          }}
        >
          新增 Order
        </Button>
      </DialogTitle>

      <DialogContent dividers>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {isAdding && (
          <Box
            component="form"
            onSubmit={handleCreateOrder}
            sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}
          >
            <Stack spacing={1.5}>
              <TextField
                label="新增醫囑內容"
                placeholder="例如：超過120請施打8u"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                fullWidth
                multiline
                minRows={2}
                autoFocus
                disabled={submitting}
              />
              <Stack direction="row" spacing={1} justifyContent="flex-end">
                <Button
                  size="small"
                  onClick={() => {
                    setIsAdding(false);
                    setNewMessage('');
                    setError('');
                  }}
                  disabled={submitting}
                >
                  取消
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  size="small"
                  disabled={submitting || !newMessage.trim()}
                >
                  儲存
                </Button>
              </Stack>
            </Stack>
          </Box>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : orders.length === 0 ? (
          <Typography color="text.secondary" align="center" sx={{ py: 3 }}>
            尚無醫囑紀錄，可點擊右上角「新增 Order」建立。
          </Typography>
        ) : (
          <List disablePadding>
            {orders.map((order, index) => {
              const isEditing = editingOrderId === order.id;

              return (
                <React.Fragment key={order.id}>
                  {index > 0 && <Divider component="li" />}
                  <ListItem
                    alignItems="flex-start"
                    sx={{ px: 0, py: 1.5, display: 'block' }}
                  >
                    {isEditing ? (
                      <Stack spacing={1}>
                        <TextField
                          value={editingMessage}
                          onChange={(e) => setEditingMessage(e.target.value)}
                          fullWidth
                          multiline
                          minRows={2}
                          size="small"
                          autoFocus
                          disabled={submitting}
                        />
                        <Stack
                          direction="row"
                          spacing={1}
                          justifyContent="flex-end"
                        >
                          <Button
                            size="small"
                            startIcon={<CloseIcon />}
                            onClick={handleCancelEdit}
                            disabled={submitting}
                          >
                            取消
                          </Button>
                          <Button
                            variant="contained"
                            size="small"
                            startIcon={<CheckIcon />}
                            onClick={() => handleSaveEdit(order.id)}
                            disabled={submitting || !editingMessage.trim()}
                          >
                            儲存
                          </Button>
                        </Stack>
                      </Stack>
                    ) : (
                      <Stack
                        direction="row"
                        alignItems="flex-start"
                        justifyContent="space-between"
                        spacing={1}
                      >
                        <Box sx={{ flex: 1 }}>
                          <Typography
                            variant="body1"
                            sx={{ whiteSpace: 'pre-wrap' }}
                          >
                            {order.message}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            display="block"
                            sx={{ mt: 0.5 }}
                          >
                            建立：{formatDateTime(order.created_at)}
                            {order.updated_at &&
                              order.updated_at !== order.created_at &&
                              ` ｜ 更新：${formatDateTime(order.updated_at)}`}
                          </Typography>
                        </Box>
                        <IconButton
                          aria-label="編輯醫囑"
                          size="small"
                          onClick={() => handleStartEdit(order)}
                          disabled={submitting}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    )}
                  </ListItem>
                </React.Fragment>
              );
            })}
          </List>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>關閉</Button>
      </DialogActions>
    </Dialog>
  );
}

export default OrderDialog;
