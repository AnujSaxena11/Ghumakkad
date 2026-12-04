const tokenCache = new Map();
const pendingRequests = new Map();

export async function getCsrfToken(endpoint) {
  if (tokenCache.has(endpoint)) return tokenCache.get(endpoint);
  if (pendingRequests.has(endpoint)) return pendingRequests.get(endpoint);

  const request = fetch(endpoint, { credentials: 'include' })
    .then(async (response) => {
      if (!response.ok) return '';
      const data = await response.json();
      const token = data.csrfToken || '';
      if (token) tokenCache.set(endpoint, token);
      return token;
    })
    .catch(() => '')
    .finally(() => pendingRequests.delete(endpoint));

  pendingRequests.set(endpoint, request);
  return request;
}