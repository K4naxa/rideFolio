/// <reference types="multer" />

// Forces the @types/multer global augmentation
// (`declare global { namespace Express.Multer { interface File } }`) into the
// compilation. Nothing in src/ imports `multer` directly (NestJS bundles it
// inside @nestjs/platform-express), so before this file we relied on TypeScript
// auto-including node_modules/@types/*. The typescript@6 / @types/express@5
// upgrade changed that auto-inclusion, leaving `Express.Multer.File` resolving
// to `any` and cascading into TS2694 + typescript-eslint no-unsafe-* errors.
// See: https://github.com/DefinitelyTyped/DefinitelyTyped/issues/47780
