import fs from 'fs';
import path from 'path';
import { Application } from 'express';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';

const openApiPath = path.join(__dirname, '../../../docs/openapi.yaml');

const loadOpenApiSpec = () => {
  const fileContents = fs.readFileSync(openApiPath, 'utf8');
  return YAML.parse(fileContents);
};

export const setupSwagger = (app: Application) => {
  const swaggerDocument = loadOpenApiSpec();

  app.use(
    '/api/v1/docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument, {
      customSiteTitle: 'J&K Cabinetry API Docs',
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
      },
    }),
  );

  app.get('/api/v1/docs.json', (_req, res) => {
    res.json(swaggerDocument);
  });
};
