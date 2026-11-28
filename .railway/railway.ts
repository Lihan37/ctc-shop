import { defineRailway, project, service } from 'railway/iac';
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = 'ctc-api';
export default defineRailway(() => {
  const ctcApi = service('ctc-api', {
    build: { buildEnvironment: 'V3', builder: 'DOCKERFILE', dockerfilePath: 'Dockerfile.backend' },
    start: 'node dist/backend/index.js',
    healthcheck: '/health',
    healthcheckTimeout: 120,
    preDeploy: 'npm run release:backend',
    replicas: { 'asia-southeast1-eqsg3a': 1 },
  });

  return project('ctc-shop', {
    variables: { managed: false },
    resources: [ctcApi],
  });
});
