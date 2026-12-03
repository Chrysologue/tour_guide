const API_URL = import.meta.env.VITE_API_URL;

export async function apiRequest(endpoint, method = 'GET', body = null) {
  const options = {
    method,
    credentials: 'include',
    headers: {},
  };

  if (body instanceof FormData) {
    // File uploads: let the browser set the multipart Content-Type and boundary
    options.body = body;
  } else if (body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${endpoint}`, options);

  // Some responses (204, errors from proxies) have no JSON body
  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      data?.error || data?.message || `Request failed (${response.status})`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
