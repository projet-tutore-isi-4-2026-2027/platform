/**
 * Architecture rules (architecture doc 6, 16 and 19.12), light model:
 *   presentation -> application <- infrastructure, everything assembled in bootstrap.
 * Checked by test/architecture.spec.ts (npm test) and by `npm run test:arch`.
 */
module.exports = {
  forbidden: [
    {
      name: 'application-is-independent',
      comment: 'application only knows its own ports: never an adapter, a controller or the assembly',
      severity: 'error',
      from: { path: '^src/application' },
      to: { path: '^src/(infrastructure|presentation|bootstrap)' },
    },
    {
      name: 'application-has-no-technical-library',
      comment: 'database, broker and SMTP libraries belong to infrastructure / presentation',
      severity: 'error',
      from: { path: '^src/application' },
      to: { path: 'node_modules/(typeorm|pg|amqplib|amqp-connection-manager|nodemailer|@nestjs/typeorm)/' },
    },
    {
      name: 'use-cases-are-independent',
      comment: 'a use case never calls another one: shared logic goes to application/delivery',
      severity: 'error',
      from: { path: '^src/application/commands/([^/]+)/' },
      to: { path: '^src/application/commands/', pathNot: '^src/application/commands/$1/' },
    },
    {
      name: 'infrastructure-does-not-know-presentation',
      severity: 'error',
      from: { path: '^src/infrastructure' },
      to: { path: '^src/(presentation|bootstrap)' },
    },
    {
      name: 'presentation-does-not-use-adapters',
      comment: 'presentation talks to the application (use cases), never directly to an adapter',
      severity: 'error',
      from: { path: '^src/presentation' },
      to: { path: '^src/(infrastructure|bootstrap)' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '\\.spec\\.ts$' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: { extensions: ['.ts', '.js'] },
  },
};
