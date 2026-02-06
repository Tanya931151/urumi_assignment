const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const { ensureNamespace, deleteNamespace, listStoreNamespaces, getNamespaceEvents, k8sApi } = require('./lib/k8s');
const { helmInstall, helmUninstall } = require('./lib/helm');
const path = require('path');

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());

// Helper to generate a random password
const generatePassword = () => crypto.randomBytes(12).toString('hex');

app.get('/api/stores', async (req, res) => {
    try {
        const stores = await listStoreNamespaces();
        const urumiNamespaces = stores.map(ns => ({
            id: ns.metadata.name,
            name: ns.metadata.annotations?.['store-name'] || ns.metadata.name,
            status: ns.status.phase === 'Active' ? 'Ready' : 'Provisioning',
            url: `http://${ns.metadata.name}.localtest.me`,
            createdAt: ns.metadata.creationTimestamp,
            type: ns.metadata.annotations?.['store-type'] || 'WooCommerce'
        }));
        res.json(urumiNamespaces);
    } catch (err) {
        console.error('Error fetching stores:', err);
        res.status(500).json({ error: 'Failed to fetch stores' });
    }
});

app.post('/api/stores', async (req, res) => {
    const { name, type } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const storeId = `store-${uuidv4().split('-')[0]}`;
    const namespace = storeId;
    const chartPath = path.join(__dirname, '../charts', type === 'Medusa' ? 'medusa' : 'woocommerce');

    try {
        // 1. Create namespace with labels/annotations
        await k8sApi.createNamespace({
            body: {
                metadata: {
                    name: namespace,
                    labels: {
                        'urumi-platform': 'store',
                        'type': type === 'Medusa' ? 'medusa' : 'woocommerce'
                    },
                    annotations: {
                        'store-name': name,
                        'store-type': type || 'WooCommerce'
                    }
                }
            }
        });

        // 2. Trigger Helm install in background
        const mariadbPassword = generatePassword();
        helmInstall(storeId, namespace, chartPath, {
            'ingress.hostname': `${namespace}.localtest.me`,
            'mariadb.auth.password': mariadbPassword,
            'mariadb.auth.rootPassword': generatePassword(),
            'mysql.password': mariadbPassword
        }).catch(err => console.error(`Failed to provision ${storeId}:`, err));

        res.status(202).json({ id: storeId, status: 'Provisioning' });
    } catch (err) {
        console.error('Error creating store:', err);
        res.status(500).json({ error: 'Failed to create store', details: err.message });
    }
});

app.delete('/api/stores/:id', async (req, res) => {
    const storeId = req.params.id;
    const namespace = storeId;
    try {
        // 1. Uninstall Helm release
        await helmUninstall(storeId, namespace);
        // 2. Delete namespace
        await deleteNamespace(namespace);
        res.json({ message: 'Store deletion initiated' });
    } catch (err) {
        console.error('Error deleting store:', err);
        res.status(500).json({ error: 'Failed to delete store' });
    }
});

app.get('/api/stores/:id/events', async (req, res) => {
    const storeId = req.params.id;
    try {
        const events = await getNamespaceEvents(storeId);
        res.json(events);
    } catch (err) {
        console.error('Error fetching events:', err);
        res.status(500).json({ error: 'Failed to fetch events' });
    }
});

app.listen(port, () => {
    console.log(`Backend listening at http://localhost:${port}`);
});
