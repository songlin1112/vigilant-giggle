const {
  API_RUNTIME,
  LOCAL_API_BASE_URL,
  CLOUDBASE_ENV_ID,
  CLOUDBASE_SERVICE_NAME,
  getContainerConfig
} = require('./config')

function safeStringify(value) {
  try {
    return JSON.stringify(value, null, 2)
  } catch (err) {
    return String(value)
  }
}

function ensurePath(path) {
  const value = String(path || '').trim()
  if (!value) {
    return '/'
  }
  return value.startsWith('/') ? value : `/${value}`
}

function buildRequestHeader(header = {}) {
  const token = wx.getStorageSync('token') || ''
  const xUserId = wx.getStorageSync('X_USER_ID') || ''

  return {
    'Content-Type': 'application/json',
    ...(API_RUNTIME === 'cloud' ? { 'X-WX-SERVICE': CLOUDBASE_SERVICE_NAME } : {}),
    ...(xUserId ? { 'X-User-Id': String(xUserId) } : {}),
    ...(token ? { 'X-Session-Token': String(token) } : {}),
    ...header
  }
}

function normalizeCallContainerResponse(raw, requestMeta) {
  const statusCode =
    raw.statusCode ||
    (raw.header && (raw.header['x-http-status'] || raw.header['X-Http-Status'])) ||
    200

  return {
    statusCode: Number(statusCode) || 200,
    data: raw.data,
    header: raw.header || {},
    errMsg: raw.errMsg || '',
    requestMeta
  }
}

function buildLocalUrl(path) {
  const base = String(LOCAL_API_BASE_URL || '').replace(/\/+$/, '')
  return `${base}${path}`
}

function requestByCloud({ path, method, data, header }) {
  return new Promise((resolve, reject) => {
    wx.cloud.callContainer({
      config: getContainerConfig(),
      path,
      method,
      header,
      data,
      success(raw) {
        const res = normalizeCallContainerResponse(raw, {
          runtime: 'cloud',
          env: CLOUDBASE_ENV_ID,
          service: CLOUDBASE_SERVICE_NAME,
          method,
          path
        })

        console.log('[CONTAINER RESPONSE]', {
          method,
          path,
          statusCode: res.statusCode,
          data: res.data
        })

        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
          return
        }

        reject({
          type: 'HTTP_ERROR',
          runtime: 'cloud',
          env: CLOUDBASE_ENV_ID,
          service: CLOUDBASE_SERVICE_NAME,
          path,
          method,
          statusCode: res.statusCode,
          data: res.data,
          full: res
        })
      },
      fail(err) {
        console.log('[CONTAINER REQUEST FAIL]', {
          method,
          path,
          error: err
        })

        reject({
          type: 'NETWORK_ERROR',
          runtime: 'cloud',
          env: CLOUDBASE_ENV_ID,
          service: CLOUDBASE_SERVICE_NAME,
          path,
          method,
          error: err
        })
      }
    })
  })
}

function requestByLocal({ path, method, data, header }) {
  const url = buildLocalUrl(path)

  return new Promise((resolve, reject) => {
    wx.request({
      url,
      method,
      data,
      header,
      success(res) {
        console.log('[LOCAL RESPONSE]', {
          method,
          url,
          statusCode: res.statusCode,
          data: res.data
        })

        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
          return
        }

        reject({
          type: 'HTTP_ERROR',
          runtime: 'local',
          url,
          method,
          statusCode: res.statusCode,
          data: res.data,
          full: res
        })
      },
      fail(err) {
        console.log('[LOCAL REQUEST FAIL]', {
          method,
          url,
          error: err
        })

        reject({
          type: 'NETWORK_ERROR',
          runtime: 'local',
          url,
          method,
          error: err
        })
      }
    })
  })
}

function request({ url, method = 'GET', data = {}, header = {} }) {
  const path = ensurePath(url)
  const upperMethod = String(method || 'GET').toUpperCase()
  const finalHeader = buildRequestHeader(header)

  console.log('[REQUEST]', {
    runtime: API_RUNTIME,
    method: upperMethod,
    path,
    localUrl: API_RUNTIME === 'local' ? buildLocalUrl(path) : '',
    data,
    token: finalHeader['X-Session-Token'] ? 'EXISTS' : 'EMPTY',
    xUserId: finalHeader['X-User-Id'] || 'EMPTY'
  })

  if (API_RUNTIME === 'local') {
    return requestByLocal({
      path,
      method: upperMethod,
      data,
      header: finalHeader
    })
  }

  return requestByCloud({
    path,
    method: upperMethod,
    data,
    header: finalHeader
  })
}

module.exports = {
  request,
  safeStringify
}
