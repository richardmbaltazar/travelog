export function saveSearchLog(uid, destinationName) {
  const existingLogs = JSON.parse(localStorage.getItem('searchLogs') || '[]');

  const newLog = {
    uid,
    destinationName,
    searchedAt: new Date().toISOString(),
  };

  existingLogs.push(newLog);
  localStorage.setItem('searchLogs', JSON.stringify(existingLogs));
}

export function getSearchLogs(uid) {
  const logs = JSON.parse(localStorage.getItem('searchLogs') || '[]');
  return logs
    .filter((log) => log.uid === uid)
    .sort((a, b) => new Date(b.searchedAt) - new Date(a.searchedAt));
}
