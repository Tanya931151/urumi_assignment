const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

/**
 * Installs or upgrades a Helm chart.
 */
async function helmInstall(releaseName, namespace, chartPath, values = {}) {
    const valuesFlags = Object.entries(values)
        .map(([key, val]) => `--set ${key}=${val}`)
        .join(' ');

    const command = `helm upgrade --install ${releaseName} ${chartPath} --namespace ${namespace} --create-namespace ${valuesFlags}`;
    const { stdout, stderr } = await execPromise(command);
    if (stderr && !stderr.includes('WARNING')) {
        console.error(`Helm install error: ${stderr}`);
    }
    return stdout;
}

/**
 * Uninstalls a Helm release.
 */
async function helmUninstall(releaseName, namespace) {
    const command = `helm uninstall ${releaseName} --namespace ${namespace}`;
    try {
        const { stdout } = await execPromise(command);
        return stdout;
    } catch (err) {
        if (err.message.includes('not found')) {
            return 'Release not found, skipping.';
        }
        throw err;
    }
}

module.exports = {
    helmInstall,
    helmUninstall
};
