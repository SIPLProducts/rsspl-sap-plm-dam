'use strict';

/** Preserve an explicitly supplied payload for any HTTP method, including GET. */
function requestData(body) {
  return body === undefined ? undefined : body;
}

module.exports = { requestData };