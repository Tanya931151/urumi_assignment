const k8s = require('@kubernetes/client-node');
const kc = new k8s.KubeConfig();
kc.loadFromDefault();
const k8sApi = kc.makeApiClient(k8s.CoreV1Api);

async function test() {
    try {
        console.log('Fetching namespaces...');
        const res = await k8sApi.listNamespace();
        console.log('Result type:', typeof res);
        console.log('Result keys:', res ? Object.keys(res) : 'null');

        const namespaces = res.body ? res.body.items : (res.items || []);
        console.log('Namespaces found:', namespaces.length);

        const testNs = 'test-ns-' + Math.random().toString(36).substring(7);
        console.log(`Attempting to create namespace: ${testNs}`);

        await k8sApi.createNamespace({
            metadata: { name: testNs }
        });
        console.log('Success! Namespace created.');

        await k8sApi.deleteNamespace(testNs);
        console.log('Success! Namespace deleted.');
    } catch (err) {
        console.error('FAILED');
        console.error('Error properties:', Object.keys(err));
        console.error('Message:', err.message);
        if (err.response) {
            console.error('Status:', err.response.statusCode);
            console.error('Body:', JSON.stringify(err.response.body, null, 2));
        } else {
            console.error('Full error:', err);
        }
    }
}

test();
