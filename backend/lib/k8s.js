const k8s = require('@kubernetes/client-node');

const kc = new k8s.KubeConfig();
kc.loadFromDefault();

const k8sApi = kc.makeApiClient(k8s.CoreV1Api);
const k8sAppsApi = kc.makeApiClient(k8s.AppsV1Api);
const k8sNetworkingApi = kc.makeApiClient(k8s.NetworkingV1Api);

/**
 * Ensures a namespace exists, creating it if it doesn't.
 */
async function ensureNamespace(name) {
  try {
    await k8sApi.readNamespace({ name });
  } catch (err) {
    if (err.response && err.response.statusCode === 404) {
      await k8sApi.createNamespace({
        body: { metadata: { name } }
      });
    } else {
      throw err;
    }
  }
}

/**
 * Deletes a namespace and all its resources.
 */
async function deleteNamespace(name) {
  try {
    await k8sApi.deleteNamespace({ name });
  } catch (err) {
    if (err.response && err.response.statusCode !== 404) {
      throw err;
    }
  }
}

/**
 * Lists all namespaces that are stores (using a label).
 */
async function listStoreNamespaces() {
  const res = await k8sApi.listNamespace();
  return res.items.filter(ns => ns.metadata.labels && ns.metadata.labels['urumi-platform'] === 'store');
}

/**
 * Fetches recent events for a namespace.
 */
async function getNamespaceEvents(namespace) {
  const res = await k8sApi.listNamespacedEvent({ namespace });
  return res.items.map(event => ({
    type: event.type,
    reason: event.reason,
    message: event.message,
    timestamp: event.lastTimestamp || event.firstTimestamp || event.metadata.creationTimestamp
  })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

module.exports = {
  ensureNamespace,
  deleteNamespace,
  listStoreNamespaces,
  getNamespaceEvents,
  k8sApi,
  k8sAppsApi,
  k8sNetworkingApi
};
